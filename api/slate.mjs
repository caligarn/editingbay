import {makeSlateHandler} from '../server/slate-core.mjs';
import {configuration,authenticatedOwner} from '../server/auth.mjs';
import {blobStore} from '../server/blob-store.mjs';
export default {async fetch(request){const settings=configuration();if(!settings)return makeSlateHandler()(request);const store=blobStore();return makeSlateHandler({enabled:!!store,mode:settings.mode,ownerSubject:settings.owner,origin:settings.origin,authorize:req=>authenticatedOwner(req,settings),store})(request)}};
