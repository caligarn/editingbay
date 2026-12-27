// Fixed private paths; Vercel project OIDC only. No arbitrary blob pathname or permanent token.
import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
const paths={canary:'editingbay/canary-v1.json',live:'editingbay/slate-v1.json'};
export function blobStore(env=process.env){if(!env.BLOB_STORE_ID||env.BLOB_READ_WRITE_TOKEN)return null;
 return {async read(mode){const path=paths[mode];if(!path)throw Error('mode');const result=await get(path,{access:'private',useCache:false,storeId:env.BLOB_STORE_ID});if(!result)return null;if(result.statusCode!==200||!result.stream||result.blob.size>3500000)throw Error('unavailable');const text=await new Response(result.stream).text();return {data:JSON.parse(text),etag:result.blob.etag}},
 async write(mode,data,etag){const path=paths[mode];if(!path)throw Error('mode');try{const options={access:'private',storeId:env.BLOB_STORE_ID,addRandomSuffix:false,contentType:'application/json',...(etag?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})};const saved=await put(path,JSON.stringify(data),options);return {etag:saved.etag}}catch(err){if(err instanceof BlobPreconditionFailedError||err?.name==='BlobAlreadyExistsError')return {conflict:true};throw err}}};
}
