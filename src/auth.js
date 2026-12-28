import { AuthClient } from '@supabase/auth-js';
import { origin, publishableKey } from './supabase-config.js';

const auth = new AuthClient({
  url: origin + '/auth/v1',
  headers: { apikey: publishableKey },
  storageKey: 'editingbay.cloud.auth.v1',
  detectSessionInUrl: false,
  persistSession: true,
  autoRefreshToken: true,
});

async function rpc(name, body, userId) {
  const {data: {session}} = await auth.getSession();
  if (!session || session.user.id !== userId) throw Error('Sign in again to access the cloud slate.');
  const res = await fetch(origin + '/rest/v1/rpc/editingbay_' + name, {
    method: 'POST', cache: 'no-store',
    headers: {apikey: publishableKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type':'application/json'},
    signal: AbortSignal.timeout(30000), body: JSON.stringify(body)
  });
  if (res.status === 409) throw Error('The cloud copy changed. Close this window and refresh the desk before editing again.');
  if (res.status === 403) throw Object.assign(Error('This account does not have EditingBay access. Contact the desk owner.'), {accessDenied:true});
  if (res.status === 401) throw Error('Your session expired. Sign in again.');
  if (!res.ok) throw Error('Could not reach the cloud slate. Please retry.');
  return res.json();
}

// The default hosted Supabase email contains a link. Verify its token here so
// the owner can finish signing in on this device without a redirect.
async function verify(email, value) {
  let credentials;
  if (/^\d{6,10}$/.test(value)) {
    credentials = {email, token:value, type:'email'};
  } else {
    let url;
    try { url = new URL(value); } catch {}
    const token = url?.searchParams.get('token') || url?.searchParams.get('token_hash');
    if (url?.origin !== origin || url.pathname !== '/auth/v1/verify' || !token ||
        !['signup','magiclink','email'].includes(url.searchParams.get('type'))) {
      throw Error('Paste the sign-in link or code from your EditingBay email.');
    }
    credentials = {token_hash:token, type:'email'};
  }
  const {data,error} = await auth.verifyOtp(credentials);
  if (error || !data.session) throw Error('Invalid or expired sign-in. Request a new email.');
  if (data.session.user.email?.toLowerCase() !== email.toLowerCase()) {
    await auth.signOut({scope:'local'});
    throw Error('That link was issued for another email address.');
  }
  return data.session.user;
}

window.editingBayCloud = {
  async send(email) {
    const {error}=await auth.signInWithOtp({email});
    if(error) throw Error(error.status===429?'Email limit reached. Try again later.':'Email could not be sent. Check the address and email provider.');
  },
  verify,
  async user() { return (await auth.getSession()).data.session?.user; },
  async signOut() {
    const {error} = await auth.signOut({scope:'local'});
    if (error) throw error;
  },
  onSignOut(fn) { auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT') fn();}); },
  read:(id,known)=>rpc('read',{known},id),
  save:(id,changes,initial=false)=>rpc('save',{changes,initial},id),
};
