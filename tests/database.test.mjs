import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('private desk, atomic imports and concurrent edits', async t => {
  const db = new PGlite();
  t.after(()=>db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    grant usage on schema auth to authenticated;
    create function auth.jwt() returns jsonb language sql stable as
      $$ select current_setting('test.claims',true)::jsonb $$;
    create function auth.uid() returns uuid language sql stable as
      $$ select (auth.jwt()->>'sub')::uuid $$;
  `);
  for (const file of (await readdir('supabase/migrations')).sort()) {
    await db.exec(await readFile('supabase/migrations/'+file,'utf8'));
  }
  await db.exec(`
    insert into editingbay.members values ('owner@example.test','owner'),('editor@example.test','editor');
    set role anon;
  `);
  const fetchRows = async (known={})=>(await db.query(
    'select public.editingbay_read($1) as data',[JSON.stringify(known)])).rows[0].data;
  const save = async (changes,initial=false)=>(await db.query(
    'select public.editingbay_save($1,$2) as data',[JSON.stringify(changes),initial])).rows[0].data;
  const login = async (email,anonymous=false)=>db.query(
    "select set_config('test.claims',$1,false)",[JSON.stringify({email,sub:crypto.randomUUID(),is_anonymous:anonymous})]);
  const one={id:'alpha',title:'First',links:[{url:'https://example.org'}],gates:[true]};
  const two={id:'beta',title:'Second'};
  await assert.rejects(fetchRows(), {code:'42501'});
  await assert.rejects(save([{project:one}]), {code:'42501'});
  await db.exec('set role authenticated');
  await login('other@example.test');
  await assert.rejects(fetchRows(), {code:'42501'});
  await assert.rejects(save([{project:one}]), {code:'42501'});
  await assert.rejects(db.exec("insert into editingbay.members values ('other@example.test','editor')"), {code:'42501'});
  await login('owner@example.test',true);
  await assert.rejects(fetchRows(), {code:'42501'});
  await login('OWNER@example.test');
  assert.deepEqual(await fetchRows(),[]);
  const rev=await save([{project:one},{project:two}],true);
  assert.deepEqual(await fetchRows(rev),[]);
  assert.equal((await fetchRows()).length,2);
  await assert.rejects(save([{project:{id:'new',title:'New'}}],true),{code:'PT409'});
  await assert.rejects(save([{project:one}]),{code:'PT409'});
  await login('editor@example.test');
  const updated={...two,title:'Revised'};
  const newer=await save([{project:updated,base:rev.beta}]);
  assert.notEqual(newer.beta,rev.beta);
  assert.deepEqual(await fetchRows(rev),[{project:updated,revision:newer.beta}]);
  await assert.rejects(save([{project:{...one,title:'Rollback'},base:rev.alpha},
    {project:two,base:rev.beta}]),{code:'PT409'});
  assert.deepEqual((await fetchRows())[0].project,one);
  await assert.rejects(db.exec('delete from editingbay.projects'),{code:'42501'});
  await login('other@example.test');
  assert.deepEqual((await db.query('select * from editingbay.projects')).rows,[]);
  await assert.rejects(fetchRows(), {code:'42501'});
});
