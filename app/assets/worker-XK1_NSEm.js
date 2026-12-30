var o=Object.create,to=Object.defineProperty,so=Object.getOwnPropertyDescriptor,ts=Object.getOwnPropertyNames,i=Object.getPrototypeOf,a=Object.prototype.hasOwnProperty,e=(e,t)=>()=>(t||(e((t={exports:{}}).exports,t,t.exports),e=null),t.exports),s=(e,t,n,r)=>{if(t&&typeof t==`object`||typeof t==`function`)for(let i of ts(t))!a.call(e,i)&&i!==n&&(r=so(t,i),to(e,i,{get:r&&r.get&&!r.configurable?r.get:()=>t[i],enumerable:!r||r.enumerable}));return e},c=(e,t,n)=>(n=e==null?{}:o(i(e)),s(t||!e||!e.__esModule||!a.call(e,`default`)?to(n,`default`,{value:e,enumerable:!0}):n,e)),l=/* @__PURE__ */ (e=>typeof require<`u`?require:typeof Proxy<`u`?new Proxy(e,{get:(e,t)=>(typeof require<`u`?require:e)[t]}):e)(function(e){if(typeof require<`u`)return require.apply(this,arguments);throw Error('Calling `require` for "'+e+"\" in an environment that doesn't expose the `require` function. See https://rolldown.rs/in-depth/bundling-cjs#require-external-modules for more details.")}),u=Object.defineProperty,d=Object.defineProperties,f=Object.getOwnPropertyDescriptors,p=Object.getOwnPropertySymbols,m=Object.prototype.hasOwnProperty,h=Object.prototype.propertyIsEnumerable,g=(e,t)=>(t=Symbol[e])?t:Symbol.for(`Symbol.`+e),_=Math.pow,v=(e,t,n)=>t in e?u(e,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):e[t]=n,y=(e,t)=>{for(var n in t||={})m.call(t,n)&&v(e,n,t[n]);if(p)for(var n of p(t))h.call(t,n)&&v(e,n,t[n]);return e},b=(e,t)=>d(e,f(t)),x=(e,t)=>{var n={};for(var r in e)m.call(e,r)&&t.indexOf(r)<0&&(n[r]=e[r]);if(e!=null&&p)for(var r of p(e))t.indexOf(r)<0&&h.call(e,r)&&(n[r]=e[r]);return n},S=(e,t,n)=>v(e,typeof t==`symbol`?t:t+``,n),C=(e,t,n)=>new Promise((r,i)=>{var a=e=>{try{s(n.next(e))}catch(e){i(e)}},o=e=>{try{s(n.throw(e))}catch(e){i(e)}},s=e=>e.done?r(e.value):Promise.resolve(e.value).then(a,o);s((n=n.apply(e,t)).next())}),w=function(e,t){this[0]=e,this[1]=t},T=(e,t,n)=>{var r=(e,t,i,a)=>{try{var o=n[e](t),s=(t=o.value)instanceof w,c=o.done;Promise.resolve(s?t[0]:t).then(n=>s?r(e===`return`?e:`next`,t[1]?{done:n.done,value:n.value}:n,i,a):i({value:n,done:c})).catch(e=>r(`throw`,e,i,a))}catch(e){a(e)}},i=e=>a[e]=t=>new Promise((n,i)=>r(e,t,n,i)),a={};return n=n.apply(e,t),a[g(`asyncIterator`)]=()=>a,i(`next`),i(`throw`),i(`return`),a},E=(e,t,n)=>(t=e[g(`asyncIterator`)])?t.call(e):(e=e[g(`iterator`)](),t={},n=(n,r)=>(r=e[n])&&(t[n]=t=>new Promise((n,i,a)=>(t=r.call(e,t),a=t.done,Promise.resolve(t.value).then(e=>n({value:e,done:a}),i)))),n(`next`),n(`return`),t),D={maxFileSize:0xffffffff,shardSize:0x80000000},O=0x46554747,k=`general.alignment`,ee=`split.no`,te=`split.count`,ne=`split.tensors.count`,re={0:1,1:1,2:2,3:2,4:4,5:4,6:4,7:1,10:8,11:8,12:8},ie=class extends Error{},ae=class{constructor(e){this.bytes=e,S(this,`pos`,0),S(this,`view`),this.view=new DataView(e.buffer,e.byteOffset,e.byteLength)}need(e){if(this.pos+e>this.bytes.byteLength)throw new ie}u32(){this.need(4);let e=this.view.getUint32(this.pos,!0);return this.pos+=4,e}u16(){this.need(2);let e=this.view.getUint16(this.pos,!0);return this.pos+=2,e}u64(){this.need(8);let e=Number(this.view.getBigUint64(this.pos,!0));return this.pos+=8,e}skip(e){this.need(e),this.pos+=e}str(){let e=this.u64();this.need(e);let t=new TextDecoder().decode(this.bytes.subarray(this.pos,this.pos+e));return this.pos+=e,t}skipValue(e){if(e===8)this.skip(this.u64());else if(e===9){let e=this.u32(),t=this.u64();if(e===8||e===9)for(let n=0;n<t;n++)this.skipValue(e);else this.skip(t*this.typeSize(e))}else this.skip(this.typeSize(e))}slice(e){return this.bytes.slice(e,this.pos)}typeSize(e){let t=re[e];if(t===void 0)throw Error(`Unknown GGUF type ${e}`);return t}},oe=e=>{let t=new ae(e);if(t.u32()!==O)throw Error(`Not a GGUF file`);let n=t.u32();if(n<2)throw Error(`Unsupported GGUF version ${n}`);let r=t.u64(),i=t.u64(),a=[],o=32,s=0,c=``,l=``;for(let e=0;e<i;e++){let e=t.pos,n=t.str(),r=t.u32();n===k&&r===4?o=t.u32():n===te&&r===2?s=t.u16():n===`general.architecture`&&r===8?c=t.str():n===`general.type`&&r===8?l=t.str():t.skipValue(r),a.push({key:n,raw:t.slice(e)})}let u=[];for(let e=0;e<r;e++){let e=t.pos,n=t.str(),r=t.u32();t.skip(r*8+4);let i=t.slice(e);u.push({name:n,raw:i,offset:t.u64()})}let d=Math.ceil(t.pos/o)*o;return{version:n,splitCount:s,arch:c,type:l,kvs:a,tensors:u,alignment:o,dataStart:d}},se=e=>C(void 0,null,function*(){let t=8388608;for(;;){t=Math.min(t,e.size);let n=new Uint8Array(yield e.slice(0,t).arrayBuffer());try{return oe(n)}catch(n){if(!(n instanceof ie)||t===e.size)throw n;t*=4}}}),ce=e=>C(void 0,null,function*(){let t=yield se(e);return{arch:t.arch,type:t.type,splitCount:t.splitCount,tensorNames:t.tensors.map(e=>e.name)}}),le=class{constructor(){S(this,`parts`,[]),S(this,`length`,0)}bytes(e){this.parts.push(e),this.length+=e.byteLength}num(e,t,n){let r=new Uint8Array(t);n(new DataView(r.buffer)),this.bytes(r)}u16(e){this.num(e,2,t=>t.setUint16(0,e,!0))}u32(e){this.num(e,4,t=>t.setUint32(0,e,!0))}i32(e){this.num(e,4,t=>t.setInt32(0,e,!0))}u64(e){this.num(e,8,t=>t.setBigUint64(0,BigInt(e),!0))}str(e){let t=new TextEncoder().encode(e);this.u64(t.byteLength),this.bytes(t)}finish(e){let t=Math.ceil(this.length/e)*e,n=new Uint8Array(t),r=0;for(let e of this.parts)n.set(e,r),r+=e.byteLength;return n}},ue=1,de={erro_evt:{name:`erro_evt`,structName:`glue_msg_error`,className:`GlueMsgError`,fields:[{type:`str`,name:`message`,isNullable:!1}]},load_req:{name:`load_req`,structName:`glue_msg_load_req`,className:`GlueMsgLoadReq`,fields:[{type:`arr_str`,name:`model_paths`,isNullable:!1},{type:`str`,name:`mmproj_path`,isNullable:!0},{type:`bool`,name:`n_ctx_auto`,isNullable:!1},{type:`bool`,name:`use_mmap`,isNullable:!1},{type:`bool`,name:`use_mlock`,isNullable:!1},{type:`int`,name:`n_gpu_layers`,isNullable:!1},{type:`bool`,name:`token_embd_on_gpu`,isNullable:!0},{type:`bool`,name:`moe_cpu`,isNullable:!0},{type:`bool`,name:`moe_disk`,isNullable:!0},{type:`int`,name:`moe_cache_mib`,isNullable:!0},{type:`int`,name:`rpc_mem_max`,isNullable:!0},{type:`int`,name:`n_ctx`,isNullable:!1},{type:`int`,name:`n_threads`,isNullable:!1},{type:`str`,name:`model_alias`,isNullable:!0},{type:`int`,name:`log_level`,isNullable:!0},{type:`bool`,name:`embeddings`,isNullable:!0},{type:`bool`,name:`offload_kqv`,isNullable:!0},{type:`int`,name:`n_batch`,isNullable:!0},{type:`int`,name:`n_ubatch`,isNullable:!0},{type:`int`,name:`n_parallel`,isNullable:!0},{type:`str`,name:`pooling_type`,isNullable:!0},{type:`str`,name:`rope_scaling_type`,isNullable:!0},{type:`float`,name:`rope_freq_base`,isNullable:!0},{type:`float`,name:`rope_freq_scale`,isNullable:!0},{type:`float`,name:`yarn_ext_factor`,isNullable:!0},{type:`float`,name:`yarn_attn_factor`,isNullable:!0},{type:`float`,name:`yarn_beta_fast`,isNullable:!0},{type:`float`,name:`yarn_beta_slow`,isNullable:!0},{type:`int`,name:`yarn_orig_ctx`,isNullable:!0},{type:`str`,name:`cache_type_k`,isNullable:!0},{type:`str`,name:`cache_type_v`,isNullable:!0},{type:`bool`,name:`kv_unified`,isNullable:!0},{type:`bool`,name:`flash_attn`,isNullable:!0},{type:`bool`,name:`swa_full`,isNullable:!0},{type:`int`,name:`n_ctx_checkpoints`,isNullable:!0},{type:`int`,name:`checkpoint_min_step`,isNullable:!0},{type:`str`,name:`chat_template`,isNullable:!0},{type:`bool`,name:`jinja`,isNullable:!0},{type:`arr_str`,name:`default_template_kwargs_keys`,isNullable:!0},{type:`arr_str`,name:`default_template_kwargs_vals`,isNullable:!0},{type:`bool`,name:`reasoning`,isNullable:!0},{type:`int`,name:`image_min_tokens`,isNullable:!0},{type:`int`,name:`image_max_tokens`,isNullable:!0},{type:`bool`,name:`warmup`,isNullable:!0},{type:`bool`,name:`no_kv_offload`,isNullable:!0},{type:`bool`,name:`mmproj_offload`,isNullable:!0},{type:`bool`,name:`cont_batching`,isNullable:!0},{type:`int`,name:`n_keep`,isNullable:!0},{type:`bool`,name:`ctx_shift`,isNullable:!0},{type:`bool`,name:`cache_idle_slots`,isNullable:!0},{type:`int`,name:`n_cache_reuse`,isNullable:!0},{type:`arr_str`,name:`lora_paths`,isNullable:!0},{type:`arr_float`,name:`lora_scales`,isNullable:!0},{type:`bool`,name:`lora_init_without_apply`,isNullable:!0},{type:`str`,name:`spec_draft_model`,isNullable:!0},{type:`int`,name:`spec_draft_ngl`,isNullable:!0},{type:`int`,name:`spec_draft_n_max`,isNullable:!0},{type:`int`,name:`spec_draft_n_min`,isNullable:!0},{type:`float`,name:`spec_draft_p_min`,isNullable:!0},{type:`int`,name:`spec_draft_threads`,isNullable:!0},{type:`int`,name:`spec_draft_threads_batch`,isNullable:!0},{type:`str`,name:`spec_type`,isNullable:!0},{type:`int`,name:`spec_ngram_simple_size_n`,isNullable:!0},{type:`int`,name:`spec_ngram_simple_size_m`,isNullable:!0},{type:`int`,name:`spec_ngram_simple_min_hits`,isNullable:!0},{type:`int`,name:`spec_ngram_mod_n_min`,isNullable:!0},{type:`int`,name:`spec_ngram_mod_n_max`,isNullable:!0},{type:`int`,name:`spec_ngram_mod_n_match`,isNullable:!0},{type:`arr_str`,name:`kv_overrides_keys`,isNullable:!0},{type:`arr_str`,name:`kv_overrides_vals`,isNullable:!0},{type:`int`,name:`reasoning_budget_tokens`,isNullable:!0},{type:`str`,name:`reasoning_budget_message`,isNullable:!0},{type:`str`,name:`reasoning_format`,isNullable:!0},{type:`bool`,name:`skip_chat_parsing`,isNullable:!0},{type:`bool`,name:`prefill_assistant`,isNullable:!0}]},load_res:{name:`load_res`,structName:`glue_msg_load_res`,className:`GlueMsgLoadRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`int`,name:`n_rpc_workers`,isNullable:!1},{type:`int`,name:`n_ctx`,isNullable:!1},{type:`int`,name:`n_batch`,isNullable:!1},{type:`int`,name:`n_ubatch`,isNullable:!1},{type:`int`,name:`n_vocab`,isNullable:!1},{type:`int`,name:`n_ctx_train`,isNullable:!1},{type:`int`,name:`n_embd`,isNullable:!1},{type:`int`,name:`n_layer`,isNullable:!1},{type:`arr_str`,name:`metadata_key`,isNullable:!1},{type:`arr_str`,name:`metadata_val`,isNullable:!1},{type:`int`,name:`token_bos`,isNullable:!1},{type:`int`,name:`token_eos`,isNullable:!1},{type:`int`,name:`token_eot`,isNullable:!1},{type:`arr_int`,name:`list_tokens_eog`,isNullable:!1},{type:`bool`,name:`add_bos_token`,isNullable:!1},{type:`bool`,name:`add_eos_token`,isNullable:!1},{type:`bool`,name:`has_encoder`,isNullable:!1},{type:`int`,name:`token_decoder_start`,isNullable:!1},{type:`str`,name:`media_marker`,isNullable:!1},{type:`bool`,name:`has_image_input`,isNullable:!1},{type:`bool`,name:`has_audio_input`,isNullable:!1},{type:`bool`,name:`has_video_input`,isNullable:!1},{type:`bool`,name:`has_audio_output`,isNullable:!1},{type:`bool`,name:`has_chat`,isNullable:!1},{type:`bool`,name:`has_audio_stream`,isNullable:!1},{type:`bool`,name:`has_live_asr`,isNullable:!1},{type:`bool`,name:`has_audio_duplex`,isNullable:!1},{type:`int`,name:`audio_input_rate`,isNullable:!1},{type:`int`,name:`audio_output_rate`,isNullable:!1},{type:`int`,name:`audio_output_channels`,isNullable:!1},{type:`arr_str`,name:`audio_voices`,isNullable:!1}]},cmpl_req:{name:`cmpl_req`,structName:`glue_msg_completion_req`,className:`GlueMsgCompletionReq`,fields:[{type:`bool`,name:`is_chat`,isNullable:!1},{type:`bool`,name:`is_asr`,isNullable:!1},{type:`str`,name:`data_json`,isNullable:!1},{type:`arr_raw`,name:`files`,isNullable:!1}]},cmpl_res:{name:`cmpl_res`,structName:`glue_msg_completion_res`,className:`GlueMsgCompletionRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`int`,name:`req_id`,isNullable:!1}]},embd_req:{name:`embd_req`,structName:`glue_msg_embedding_req`,className:`GlueMsgEmbeddingReq`,fields:[{type:`str`,name:`data_json`,isNullable:!1},{type:`arr_raw`,name:`files`,isNullable:!1}]},embd_res:{name:`embd_res`,structName:`glue_msg_embedding_res`,className:`GlueMsgEmbeddingRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`str`,name:`message`,isNullable:!1},{type:`int`,name:`req_id`,isNullable:!1}]},rrnk_req:{name:`rrnk_req`,structName:`glue_msg_rerank_req`,className:`GlueMsgRerankReq`,fields:[{type:`str`,name:`data_json`,isNullable:!1}]},rrnk_res:{name:`rrnk_res`,structName:`glue_msg_rerank_res`,className:`GlueMsgRerankRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`int`,name:`req_id`,isNullable:!1}]},sys1_req:{name:`sys1_req`,structName:`glue_msg_systemone_req`,className:`GlueMsgSystemoneReq`,fields:[{type:`str`,name:`data_json`,isNullable:!1}]},sys1_res:{name:`sys1_res`,structName:`glue_msg_systemone_res`,className:`GlueMsgSystemoneRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`int`,name:`req_id`,isNullable:!1}]},tts__req:{name:`tts__req`,structName:`glue_msg_tts_req`,className:`GlueMsgTtsReq`,fields:[{type:`str`,name:`data_json`,isNullable:!1},{type:`arr_raw`,name:`files`,isNullable:!1}]},tts__res:{name:`tts__res`,structName:`glue_msg_tts_res`,className:`GlueMsgTtsRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`str`,name:`message`,isNullable:!1},{type:`int`,name:`req_id`,isNullable:!1}]},rtst_req:{name:`rtst_req`,structName:`glue_msg_realtime_start_req`,className:`GlueMsgRealtimeStartReq`,fields:[{type:`str`,name:`data_json`,isNullable:!1}]},rtst_res:{name:`rtst_res`,structName:`glue_msg_realtime_start_res`,className:`GlueMsgRealtimeStartRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`str`,name:`message`,isNullable:!1},{type:`int`,name:`req_id`,isNullable:!1}]},rtsd_req:{name:`rtsd_req`,structName:`glue_msg_realtime_send_req`,className:`GlueMsgRealtimeSendReq`,fields:[{type:`int`,name:`req_id`,isNullable:!1},{type:`str`,name:`data_json`,isNullable:!1}]},rtsd_res:{name:`rtsd_res`,structName:`glue_msg_realtime_send_res`,className:`GlueMsgRealtimeSendRes`,fields:[{type:`bool`,name:`success`,isNullable:!1}]},gres_req:{name:`gres_req`,structName:`glue_msg_get_result_req`,className:`GlueMsgGetResultReq`,fields:[{type:`int`,name:`req_id`,isNullable:!1}]},gres_res:{name:`gres_res`,structName:`glue_msg_get_result_res`,className:`GlueMsgGetResultRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`bool`,name:`has_more`,isNullable:!1},{type:`bool`,name:`is_error`,isNullable:!1},{type:`str`,name:`data_json`,isNullable:!1},{type:`raw`,name:`data_raw`,isNullable:!1}]},cncl_req:{name:`cncl_req`,structName:`glue_msg_cancel_req`,className:`GlueMsgCancelReq`,fields:[{type:`int`,name:`req_id`,isNullable:!1}]},cncl_res:{name:`cncl_res`,structName:`glue_msg_cancel_res`,className:`GlueMsgCancelRes`,fields:[{type:`bool`,name:`success`,isNullable:!1}]},slsv_req:{name:`slsv_req`,structName:`glue_msg_slot_save_req`,className:`GlueMsgSlotSaveReq`,fields:[{type:`int`,name:`id_slot`,isNullable:!1}]},slsv_res:{name:`slsv_res`,structName:`glue_msg_slot_save_res`,className:`GlueMsgSlotSaveRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`str`,name:`message`,isNullable:!1},{type:`int`,name:`n_tokens`,isNullable:!1},{type:`raw`,name:`data`,isNullable:!1}]},slrs_req:{name:`slrs_req`,structName:`glue_msg_slot_restore_req`,className:`GlueMsgSlotRestoreReq`,fields:[{type:`int`,name:`id_slot`,isNullable:!1},{type:`raw`,name:`data`,isNullable:!1}]},slrs_res:{name:`slrs_res`,structName:`glue_msg_slot_restore_res`,className:`GlueMsgSlotRestoreRes`,fields:[{type:`bool`,name:`success`,isNullable:!1},{type:`str`,name:`message`,isNullable:!1},{type:`int`,name:`n_tokens`,isNullable:!1}]},tokn_req:{name:`tokn_req`,structName:`glue_msg_tokenize_req`,className:`GlueMsgTokenizeReq`,fields:[{type:`str`,name:`data_json`,isNullable:!1}]},tokn_res:{name:`tokn_res`,structName:`glue_msg_tokenize_res`,className:`GlueMsgTokenizeRes`,fields:[{type:`str`,name:`data_json`,isNullable:!1}]},dtkn_req:{name:`dtkn_req`,structName:`glue_msg_detokenize_req`,className:`GlueMsgDetokenizeReq`,fields:[{type:`str`,name:`data_json`,isNullable:!1}]},dtkn_res:{name:`dtkn_res`,structName:`glue_msg_detokenize_res`,className:`GlueMsgDetokenizeRes`,fields:[{type:`str`,name:`data_json`,isNullable:!1}]},tbop_req:{name:`tbop_req`,structName:`glue_msg_test_backend_ops_req`,className:`GlueMsgTestBackendOpsReq`,fields:[{type:`arr_str`,name:`args`,isNullable:!1}]},tbop_res:{name:`tbop_res`,structName:`glue_msg_test_backend_ops_res`,className:`GlueMsgTestBackendOpsRes`,fields:[{type:`int`,name:`retcode`,isNullable:!1},{type:`bool`,name:`success`,isNullable:!1}]}},A=new Uint8Array([71,76,85,69]),et=0,tt={str:4,int:2,float:3,bool:1,raw:5,arr_str:9,arr_int:7,arr_float:8,arr_bool:6,arr_raw:10,null:et};new TextDecoder;var nt=/-(\d{5})-of-(\d{5})\.gguf(?:\?.*)?$/,rt=e=>{let t=e.match(nt);return t?{baseURL:e.replace(nt,``),current:parseInt(t[1]),total:parseInt(t[2])}:{baseURL:e,current:1,total:1}},it=e=>{e.every(e=>!!e.name)&&e.length>1&&e.sort((e,t)=>{let n=rt(e.name),r=rt(t.name);return n.current-r.current})},at=e=>new Promise(t=>setTimeout(t,e)),ot=e=>typeof document>`u`?new URL(e,self.location.href).href:new URL(e,document.baseURI).href,st=(e,t)=>Array(Math.max(t-String(e).length+1,0)).join(`0`)+e,ct=e=>e.reduce((e,t)=>e+t,0),j=e=>!!e?.startsWith,lt=`mmproj.gguf`,ut=`draft.gguf`,dt=e=>C(void 0,null,function*(){let t;try{t=yield ce(e)}catch{return{role:`model`}}if(t.arch===`clip`)return{role:`mmproj`};if(t.type===`adapter`)return{role:`lora`};if(t.arch===`dflash`)return{role:`draft`,spec_type:`draft-dflash`};if(t.arch===`eagle3`)return{role:`draft`,spec_type:`draft-eagle3`};if(t.splitCount<=1){let e=/* @__PURE__ */ new Set,n=/* @__PURE__ */ new Set;for(let r of t.tensorNames){let t=r.match(/^blk\.(\d+)\.(nextn\.)?/);t&&(e.add(t[1]),t[2]&&n.add(t[1]))}if(n.size>0&&[...e].every(e=>n.has(e)))return{role:`draft`,spec_type:`draft-mtp`}}return{role:`model`}}),en=(e,t,...n)=>C(void 0,[e,t,...n],function*(e,t,n=[]){let r=[],i=null,a=null,o=[...n],s=(e,t)=>{if(a)throw Error(`More than one speculative draft model is given`);a={blob:e,spec_type:t}};if(t){let e=yield dt(t);s(t,e.role===`draft`?e.spec_type:`draft-simple`)}for(let t of e){let e=yield dt(t);if(e.role===`mmproj`){if(i)throw Error(`More than one mmproj file is given`);i=t}else e.role===`lora`?o.push(t):e.role===`draft`?s(t,e.spec_type):r.push(t)}if(r.length===0)throw Error(`No model file is given`);r.length===1&&r.splice(0,1,...yield(e=>C(void 0,null,function*(){let{maxFileSize:t,shardSize:n}=D;if(e.size<t)return[e];let r=yield se(e);if(r.splitCount>1)throw Error(`A shard of a split GGUF is bigger than 4GB, please split the model into smaller shards`);let{tensors:i,alignment:a,dataStart:o}=r,s=e.size-o,c=[],l=0;i.forEach((e,t)=>{let r=t+1<i.length?i[t+1].offset:s;if(r<e.offset||t===0&&e.offset!==0)throw Error(`GGUF tensors are not stored in order`);(c.length===0||r-l>n)&&(c.push([]),l=e.offset),c[c.length-1].push(e)});let u=r.kvs.find(e=>e.key===k),d=(e.name||`model`).replace(/\.gguf$/i,``),f=e=>String(e).padStart(5,`0`);return c.map((t,n)=>{let l=t[0].offset,p=n+1<c.length?c[n+1][0].offset:s,m=n===0?r.kvs.filter(e=>!e.key.startsWith(`split.`)):u?[u]:[],h=new le;h.u32(O),h.u32(r.version),h.u64(t.length),h.u64(m.length+3);for(let e of m)h.bytes(e.raw);h.str(ee),h.u32(2),h.u16(n),h.str(te),h.u32(2),h.u16(c.length),h.str(ne),h.u32(5),h.i32(i.length);for(let e of t)h.bytes(e.raw),h.u64(e.offset-l);let g=h.finish(a),_=e.slice(o+l,o+p);return new File([g,_],`${d}-${f(n+1)}-of-${f(c.length)}.gguf`)})}))(r[0])),it(r);let c=r.map((e,t)=>({blob:e,name:`model-${st(t+1,5)}-of-${st(r.length,5)}.gguf`})),l=i?{blob:i,name:lt}:null,u=a,d=u?{blob:u.blob,name:ut,spec_type:u.spec_type}:null,f=o.map((e,t)=>({blob:e,name:`lora-${t+1}.gguf`}));return{llm:c,mmproj:l,draft:d,loras:f,all:[...c,...l?[l]:[],...d?[{blob:d.blob,name:d.name}]:[],...f]}}),tn=()=>(e=>C(void 0,null,function*(){try{return typeof MessageChannel<`u`&&new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)),WebAssembly.validate(e)}catch{return!1}}))(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,5,4,1,3,1,1,10,11,1,9,0,65,0,254,16,2,0,26,11])),M=()=>!!WebAssembly.Suspending,nn=()=>!!navigator.gpu,rn=()=>WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,15,1,13,0,65,0,253,15,65,0,253,15,253,128,2,11])),an=()=>!!navigator.userAgent.match(/Firefox\/([0-9\.]+)(?:\s|$)/),on=/^.*\.gguf(?:\?.*)?$/,sn=()=>!!navigator.userAgent.match(/Version\/([0-9\._]+).*Mobile.*Safari.*/),cn=e=>{let t=URL.createObjectURL(j(e)?new Blob([e],{type:`text/javascript`}):e);return new Worker(t,{type:`module`})},ln=e=>(...t)=>{let n=[],r,i;return n.push(new Promise((e,t)=>{r=e,i=t})),e(...t,(e,t,a)=>{a?i(a):(r([e,t]),n.push(new Promise((e,t)=>{r=e,i=t})))}),function(){return T(this,null,function*(){let e;for(let t=0,r=!1;!r;t++)[e,r]=yield new w(n[t]),delete n[t],e!==void 0&&(yield e)})}()},un=e=>M()||e,dn=16,er={autoMinSize:0xa0000000,mainMemMax:3584,singleThreadMemMax:4096},tr=`b13358-08c00f2`,nr=`// Start the main llama.cpp
let wllamaMalloc;
let wllamaStart;
let wllamaAction;
let wllamaExit;
let wllamaDebug;
let wllamaRpcServe;

let Module = null;
let lastStack = '';
let isAborted = false;
let hasMultithread = false;

//////////////////////////////////////////////////////////////
// UTILS
//////////////////////////////////////////////////////////////

// send message back to main thread
const msg = (data, transfer) => postMessage(data, transfer);

// Convert CPP log into JS log
const cppLogToJSLog = (line) => {
  const matched = line.match(/@@(DEBUG|INFO|WARN|ERROR)@@(.*)/);
  return !!matched
    ? {
        level: (matched[1] === 'INFO' ? 'debug' : matched[1]).toLowerCase(),
        text: matched[2],
      }
    : { level: 'log', text: line };
};

const getHeapU8 = () => {
  const buffer = Module.wasmMemory.buffer;
  return new Uint8Array(buffer);
};

// Get module config that forwards stdout/err to main thread
const getWModuleConfig = (_argMainScriptBlob, wasmModule) => {
  var pathConfig = RUN_OPTIONS.pathConfig;
  var pthreadPoolSize = RUN_OPTIONS.nbThread;
  var argMainScriptBlob = _argMainScriptBlob;

  hasMultithread = pthreadPoolSize > 1;

  msg({
    verb: 'console.debug',
    args: [
      \`Multithread enabled: \${hasMultithread}, pthreadPoolSize: \${pthreadPoolSize}\`,
    ],
  });

  if (!pathConfig['wllama.wasm']) {
    throw new Error('"wllama.wasm" is missing in pathConfig');
  }
  return {
    noInitialRun: true,
    // wasm is compiled by main thread; onSuccess needs the module to share it with pthreads
    instantiateWasm: function (imports, onSuccess) {
      WebAssembly.instantiate(wasmModule, imports)
        .then((instance) => onSuccess(instance, wasmModule))
        .catch(handleError);
      return {};
    },
    print: function (text) {
      if (arguments.length > 1)
        text = Array.prototype.slice.call(arguments).join(' ');
      msg({ verb: 'console.log', args: [text] });
    },
    printErr: function (text) {
      if (arguments.length > 1)
        text = Array.prototype.slice.call(arguments).join(' ');
      if (text.startsWith('@@STACK@@')) {
        lastStack = text.slice('@@STACK@@'.length);
        return;
      }
      const logLine = cppLogToJSLog(text);
      msg({ verb: 'console.' + logLine.level, args: [logLine.text] });
    },
    locateFile: function (filename, basePath) {
      const p = pathConfig[filename];
      const truncate = (str) =>
        str.length > 128 ? \`\${str.substr(0, 128)}...\` : str;
      if (filename.match(/wllama\\.worker\\.js/)) {
        msg({
          verb: 'console.error',
          args: [
            '"wllama.worker.js" is removed from v2.2.1. Hint: make sure to clear browser\\'s cache.',
          ],
        });
      } else {
        msg({
          verb: 'console.debug',
          args: [\`Loading "\${filename}" from "\${truncate(p)}"\`],
        });
        return p;
      }
    },
    mainScriptUrlOrBlob: hasMultithread
      ? argMainScriptBlob
      : 'throw new Error("Multithreading is not enabled")',
    pthreadPoolSize: hasMultithread ? pthreadPoolSize : 0,
    wasmMemory: hasMultithread ? getWasmMemory() : null,
    onAbort: function (reason) {
      isAborted = true;
      rpcFailAll();
      // the reason can be an Error (for example a failed wasm instantiate)
      const message = reason?.message ?? String(reason);
      msg({ verb: 'signal.abort', args: ['abort', message, lastStack, null] });
    },
    onExit: function (code) {
      isAborted = true;
      const callstack = new Error().stack.toString();
      msg({
        verb: 'signal.abort',
        args: ['abort', 'exit(' + code + ')', callstack, null],
      });
    },
  };
};

// Get the memory to be used by wasm. (Only used in multi-thread mode)
// Because we have a weird OOM issue on iOS, we need to try some values
// See: https://github.com/emscripten-core/emscripten/issues/19144
//      https://github.com/godotengine/godot/issues/70621
const getWasmMemory = () => {
  let minBytes = 128 * 1024 * 1024;
  let maxBytes = 4096 * 1024 * 1024;
  let stepBytes = 128 * 1024 * 1024;
  while (maxBytes > minBytes) {
    try {
      const wasmMemory = new WebAssembly.Memory({
        initial: minBytes / 65536,
        maximum: maxBytes / 65536,
        shared: true,
      });
      return wasmMemory;
    } catch (e) {
      maxBytes -= stepBytes;
      continue; // retry
    }
  }
  throw new Error('Cannot allocate WebAssembly.Memory');
};

//////////////////////////////////////////////////////////////
// MODEL FILES
//////////////////////////////////////////////////////////////

// name -> { size, blob }. The worker has the blob only without async read, see _wllama_js_file_read_sync
const fsFiles = {};

// Called from EM_JS stub in cpp/wllama-patch.cpp, returns -1 if there is no such file
const _wllama_js_file_size = (path) =>
  fsFiles[_stripModelsPrefix(path)]?.size ?? -1;

//////////////////////////////////////////////////////////////
// ASYNC FILE READ
//////////////////////////////////////////////////////////////

let isAwaitReading = false;
let pendingReadPromise = null;
let pendingReadResolve = null;
let pendingReadReject = null;

const _stripModelsPrefix = (path) => path.replace(/^\\/?models\\//, '');

// reads are split in chunks of READ_CHUNK at most (postMessage cannot send an ArrayBuffer bigger than 2GB).
// Each chunk is a new ArrayBuffer, garbage once copied to the heap: small chunks keep that garbage small while loading.
// llama.cpp uploads the weights to the GPU and to rpc workers in reads of 1MB, one round trip to the main thread each,
// so sequential reads get a read-ahead that grows (8 times the read, then 4 times more each time) up to READ_CHUNK; other reads (small tensors, the loader jumps between them) get only what they ask for
const READ_CHUNK = 32 * 1024 * 1024;
let readAhead = null; // { name, offset, bytes }: the rest of the last chunk
let seqName = null; // the next sequential read is name at seqNext
let seqNext = -1;
let seqWindow = 0;

// Files of the OPFS cache are read with a sync access handle, straight into the heap: no Blob, no round trip to the main thread
// (12-25x faster on Android). It is opened when needed and closed after each wasm call, so the cache can change the file in between
const opfsFiles = {}; // name -> { path (in OPFS), size, access, failed }

// returns the number of bytes read, or -1 to read the Blob instead
const opfsRead = async (name, offset, req_size, out_ptr) => {
  const f = opfsFiles[name];
  if (!f || f.failed) return -1;
  try {
    if (!f.access) {
      let dir = await navigator.storage.getDirectory();
      for (const d of f.path.slice(0, -1))
        dir = await dir.getDirectoryHandle(d);
      const handle = await dir.getFileHandle(f.path[f.path.length - 1]);
      f.access = await handle.createSyncAccessHandle({ mode: 'read-only' });
      if (f.access.getSize() !== f.size) {
        throw new Error('the file in the cache changed');
      }
      if (!f.used) {
        f.used = true;
        msg({
          verb: 'console.debug',
          args: [\`Reading \${name} with an OPFS sync access handle\`],
        });
      }
    }
    return f.access.read(getHeapU8().subarray(out_ptr, out_ptr + req_size), {
      at: offset,
    });
  } catch (err) {
    // for example: another tab has the file open, or the browser does not have sync access handles
    f.failed = true;
    msg({
      verb: 'console.warn',
      args: [
        \`Cannot read \${name} with an OPFS sync access handle, reading the Blob instead: \${err}\`,
      ],
    });
    return -1;
  }
};

const opfsCloseAll = () => {
  for (const f of Object.values(opfsFiles)) {
    if (f.access) {
      try {
        f.access.close();
      } catch {}
      f.access = null;
    }
  }
};

// Called from EM_ASYNC_JS stub in cpp/wllama-patch.cpp (path is already a JS string)
const _wllama_js_file_read = async (path, offset, req_size, out_ptr) => {
  const name = _stripModelsPrefix(path);
  const n = await opfsRead(name, offset, req_size, out_ptr);
  if (n >= 0) return n;
  let total = 0;
  while (total < req_size) {
    const pos = offset + total;
    const left = req_size - total;
    const ra = readAhead;
    if (
      ra &&
      ra.name === name &&
      pos >= ra.offset &&
      pos < ra.offset + ra.bytes.length
    ) {
      const start = pos - ra.offset;
      const n = Math.min(left, ra.bytes.length - start);
      getHeapU8().set(ra.bytes.subarray(start, start + n), out_ptr + total);
      total += n;
      seqName = name;
      seqNext = pos + n;
      continue;
    }
    const sequential = name === seqName && pos === seqNext;
    seqWindow = sequential ? Math.max(seqWindow * 4, left * 8) : 0;
    const size = Math.min(READ_CHUNK, Math.max(left, seqWindow));
    const bytes = await readFileBytes(name, pos, size);
    const n = Math.min(left, bytes.length);
    getHeapU8().set(bytes.subarray(0, n), out_ptr + total);
    total += n;
    readAhead = bytes.length > n ? { name, offset: pos, bytes } : null;
    seqName = name;
    seqNext = pos + n;
    if (n < left && bytes.length < size) break; // end of file
  }
  return total;
};

const readFileBytes = async (name, offset, req_size) => {
  pendingReadPromise = new Promise((res, rej) => {
    pendingReadResolve = res;
    pendingReadReject = rej;
  });
  isAwaitReading = true;

  postMessage({ verb: 'fs.read_req', args: [name, offset, req_size] });

  let data;
  try {
    data = await pendingReadPromise;
  } finally {
    isAwaitReading = false;
    pendingReadPromise = null; // do not keep the read buffer alive
    pendingReadResolve = null;
    pendingReadReject = null;
  }
  return new Uint8Array(data);
};

// Called from EM_JS stub in cpp/wllama-patch.cpp. Without async read (no JSPI, not compat), the wasm cannot wait for the main thread,
// so the worker reads the Blob itself. Returns the number of bytes read, or -1 on error
const _wllama_js_file_read_sync = (path, offset, req_size, out_ptr) => {
  const name = _stripModelsPrefix(path);
  try {
    const reader = new FileReaderSync();
    const blob = fsFiles[name].blob;
    let total = 0;
    while (total < req_size) {
      const pos = offset + total;
      const size = Math.min(READ_CHUNK, req_size - total);
      const bytes = new Uint8Array(
        reader.readAsArrayBuffer(blob.slice(pos, pos + size))
      );
      getHeapU8().set(bytes, out_ptr + total);
      total += bytes.length;
      if (bytes.length < size) break; // end of file
    }
    return total;
  } catch (err) {
    msg({ verb: 'console.error', args: [\`Cannot read \${name}: \${err}\`] });
    return -1;
  }
};

//////////////////////////////////////////////////////////////
// MAIN CODE
//////////////////////////////////////////////////////////////

const callWrapper = (name, ret, args, isAsync) => {
  const fn = Module.cwrap(
    name,
    ret,
    args,
    isAsync ? { async: true } : undefined
  );
  return async (action, req) => {
    // console.log(\`Calling \${name} with action:\`, action, 'and req:', req);
    let result;
    try {
      if (args.length === 2) {
        result = isAsync ? await fn(action, req) : fn(action, req);
      } else {
        result = fn();
      }
    } catch (ex) {
      console.error(ex);
      throw ex;
    }
    return result;
  };
};

// re-entering the wasm while a call is suspended (JSPI / asyncify) corrupts its state, so only one call runs at a time and the rest wait in the queue
let wasmCallBusy = false;
const wasmCallQueue = [];

const runWasmCall = async (callbackId, fn) => {
  if (isAborted) {
    // the wasm is dead, fail fast instead of calling into it
    msg({ callbackId, err: 'wllama has crashed, please reload the module' });
    return;
  }
  if (wasmCallBusy) {
    wasmCallQueue.push({ callbackId, fn });
    return;
  }
  wasmCallBusy = true;
  try {
    await fn();
  } finally {
    opfsCloseAll();
    wasmCallBusy = false;
    if (isAborted) {
      // do not touch the wasm again after it aborted; the main thread already rejected the queued tasks
      wasmCallQueue.length = 0;
    } else {
      const next = wasmCallQueue.shift();
      if (next) runWasmCall(next.callbackId, next.fn);
    }
  }
};

const runAction = async (data) => {
  const { args, callbackId } = data;
  const argAction = args[0];
  const argEncodedMsg = args[1];
  try {
    // >>> 0: a wasm32 pointer above 2GB arrives as a negative number
    const inputPtr = (await wllamaMalloc(argEncodedMsg.byteLength, 0)) >>> 0;
    // copy data to wasm heap
    const inputBuffer = new Uint8Array(
      getHeapU8().buffer,
      Number(inputPtr),
      argEncodedMsg.byteLength
    );
    inputBuffer.set(argEncodedMsg, 0);
    const outputPtr = (await wllamaAction(argAction, inputPtr)) >>> 0;
    if (!Number(outputPtr)) {
      msg({
        callbackId,
        err: \`Action "\${argAction}" failed, see the native log\`,
      });
      return;
    }
    // length of output buffer is written at the first 4 bytes of input buffer
    const outputLen = new Uint32Array(
      getHeapU8().buffer,
      Number(inputPtr),
      1
    )[0];
    // copy the output buffer to JS heap
    const outputBuffer = new Uint8Array(outputLen);
    const outputSrcView = new Uint8Array(
      getHeapU8().buffer,
      Number(outputPtr),
      outputLen
    );
    outputBuffer.set(outputSrcView, 0); // copy it
    msg({ callbackId, result: outputBuffer }, [outputBuffer.buffer]);
  } catch (err) {
    handleError(err);
  }
};

function handleError(err) {
  // If WASM already aborted, onAbort already sent signal.abort; skip to avoid
  // re-reporting the resulting WebAssembly.RuntimeError as a JS exception.
  if (isAborted) return;

  const message = err ? err.message || String(err) : 'Unknown error';
  const stack = err ? err.stack || String(err) : '';
  msg({
    verb: 'signal.abort',
    args: ['exception', message, stack, err],
  });
}

onmessage = async (e) => {
  if (!e.data) return;
  const { verb, args, callbackId } = e.data;

  // fs.read_res arrives while wasm is JSPI-suspended; resolve the pending promise.
  if (verb === 'fs.read_res') {
    if (pendingReadResolve) {
      pendingReadResolve(args[0]);
    }
    return;
  }

  // Guard: while awaiting a file read, reject any other incoming task.
  if (isAwaitReading) {
    if (callbackId) {
      msg({
        callbackId,
        err: 'Worker is suspended waiting for file data (JSPI)',
      });
    }
    return;
  }

  if (!callbackId) {
    msg({ verb: 'console.error', args: ['callbackId is required', e.data] });
    return;
  }

  if (verb === 'module.init') {
    const argMainScriptBlob = args[0];
    const argUseAsyncFile = args[1];
    const argWasmModule = args[2];
    const argRpc = args[3]; // { env, channels } of the rpc workers
    try {
      Module = getWModuleConfig(argMainScriptBlob, argWasmModule);
      if (argRpc) {
        rpcSetChannels(argRpc.channels);
        // ggml-rpc does its I/O in a thread per server: send the channels to the pthread workers, and add one thread per server (the exception to the pool size rule, see README-dev.md)
        const BaseWorker = self.Worker;
        self.Worker = class extends BaseWorker {
          constructor(...a) {
            super(...a);
            this.postMessage({ cmd: 'wllamaRpc', channels: argRpc.channels });
          }
        };
        if (Module.pthreadPoolSize) {
          Module.pthreadPoolSize += argRpc.channels.length;
        }
      }
      Module.preRun = () => {
        if (argUseAsyncFile) {
          Module.ENV['USE_ASYNC_FILE'] = '1';
        }
        Object.assign(Module.ENV, argRpc?.env ?? {});
      };
      Module.onRuntimeInitialized = () => {
        // async call once module is ready
        // init cwrap
        const pointer = 'number';
        // TODO: note sure why emscripten cannot bind if there is only 1 argument
        wllamaMalloc = callWrapper('wllama_malloc', pointer, [
          'number',
          pointer,
        ]);
        wllamaStart = callWrapper('wllama_start', 'string', [], true);
        wllamaAction = callWrapper(
          'wllama_action',
          pointer,
          ['string', pointer],
          true
        );
        wllamaExit = callWrapper('wllama_exit', 'string', []);
        wllamaDebug = callWrapper('wllama_debug', 'string', []);
        wllamaRpcServe = Module.cwrap(
          'wllama_rpc_serve',
          null,
          ['number', 'number'],
          { async: true }
        );
        msg({ callbackId, result: null });
      };
      wModuleInit();
    } catch (err) {
      handleError(err);
    }
    return;
  }

  if (verb === 'fs.add') {
    const [argFilename, argSize, argBlob, argOpfsPath] = args;
    fsFiles[argFilename] = { size: argSize, blob: argBlob };
    if (argOpfsPath) {
      opfsFiles[argFilename] = {
        path: argOpfsPath,
        size: argSize,
        access: null,
        failed: false,
      };
    }
    msg({ callbackId, result: null });
    return;
  }

  // rpc worker: serve the CPU backend to the main wasm, this call never returns
  if (verb === 'rpc.serve') {
    const [port, nThreads] = args;
    msg({ callbackId, result: null });
    wllamaRpcServe(port, nThreads).catch((err) => {
      rpcFailAll();
      handleError(err);
    });
    return;
  }

  if (verb === 'wllama.start') {
    await runWasmCall(callbackId, async () => {
      try {
        const result = await wllamaStart();
        msg({ callbackId, result });
      } catch (err) {
        handleError(err);
      }
    });
    return;
  }

  if (verb === 'wllama.action') {
    await runWasmCall(callbackId, () => runAction(e.data));
    return;
  }

  if (verb === 'wllama.exit') {
    await runWasmCall(callbackId, async () => {
      try {
        const result = await wllamaExit();
        msg({ callbackId, result });
      } catch (err) {
        handleError(err);
      }
    });
    return;
  }

  if (verb === 'wllama.debug') {
    await runWasmCall(callbackId, async () => {
      try {
        const result = await wllamaDebug();
        msg({ callbackId, result });
      } catch (err) {
        handleError(err);
      }
    });
    return;
  }
};
`,rr=`let accessHandle;
let fileHandler;
let writePos = 0;
let abortController = new AbortController();

// keep the first \`offset\` bytes, the next writes go after them
async function openFile(filename, offset = 0) {
  const opfsRoot = await navigator.storage.getDirectory();
  const cacheDir = await opfsRoot.getDirectoryHandle('cache', { create: true });
  fileHandler = await cacheDir.getFileHandle(filename, { create: true });
  accessHandle = await fileHandler.createSyncAccessHandle();
  accessHandle.truncate(offset);
  writePos = offset;
}

async function writeFile(buf) {
  await writeFileAt(buf, writePos);
  writePos += buf.byteLength;
}

async function writeFileAt(buf, pos) {
  let n;
  try {
    n = accessHandle.write(buf, { at: pos });
  } catch (e) {
    // iOS Safari can close the handle in the middle of a download, open a new one and try once more
    if (e?.name !== 'InvalidStateError') throw e;
    accessHandle = await fileHandler.createSyncAccessHandle();
    n = accessHandle.write(buf, { at: pos });
  }
  // Chrome stops a file at 2000MB in an incognito window, the write returns a wrong count instead of throwing
  if (n !== buf.byteLength) {
    throw new DOMException(
      \`Cannot write past \${pos} bytes, the storage is full\`,
      'QuotaExceededError'
    );
  }
}

async function closeFile() {
  accessHandle.flush();
  accessHandle.close();
}

async function writeTextFile(filename, str) {
  await openFile(filename);
  await writeFile(new TextEncoder().encode(str));
  await closeFile();
}

const throttled = (func, delay) => {
  let lastRun = 0;
  return (...args) => {
    const now = Date.now();
    if (now - lastRun > delay) {
      lastRun = now;
      func.apply(null, args);
    }
  };
};

const assertNonNull = (val) => {
  if (val === null || val === undefined) {
    throw new Error('OPFS Worker: Assertion failed');
  }
};

// respond to main thread
const resOK = () => postMessage({ ok: true });
const resProgress = (loaded, total) =>
  postMessage({ progress: { loaded, total } });
const resErr = (err) => postMessage({ err });

onmessage = async (e) => {
  try {
    if (!e.data) return;

    /**
     * @param {Object} e.data
     *
     * Fine-control FS actions:
     * - { action: 'open', filename: 'string', offset: number }
     * - { action: 'write', buf: ArrayBuffer }
     * - { action: 'close' }
     *
     * Simple write API:
     * - { action: 'write-simple', filename: 'string', buf: ArrayBuffer }
     *
     * Download API:
     * - { action: 'download', url: 'string', filename: 'string', options: Object, metadataFileName: 'string' }
     * - { action: 'download-abort' }
     */
    const {
      action,
      filename,
      buf,
      url,
      options,
      metadataFileName,
      metadataAdditional,
    } = e.data;

    if (action === 'open') {
      assertNonNull(filename);
      await openFile(filename, e.data.offset ?? 0);
      return resOK();
    } else if (action === 'write') {
      assertNonNull(buf);
      await writeFile(buf);
      return resOK();
    } else if (action === 'write-at') {
      assertNonNull(buf);
      await writeFileAt(buf, e.data.pos);
      return resOK();
    } else if (action === 'close') {
      await closeFile();
      return resOK();
    } else if (action === 'write-simple') {
      assertNonNull(filename);
      assertNonNull(buf);
      await openFile(filename);
      await writeFile(buf);
      await closeFile();
      return resOK();
    } else if (action === 'download') {
      assertNonNull(url);
      assertNonNull(filename);
      assertNonNull(metadataFileName);
      assertNonNull(options);
      assertNonNull(options.aborted);
      abortController = new AbortController();
      if (options.aborted) abortController.abort();
      const response = await fetch(url, {
        ...options,
        signal: abortController.signal,
      });
      const contentLength = response.headers.get('content-length');
      const etag = (response.headers.get('etag') || '').replace(
        /[^A-Za-z0-9]/g,
        ''
      );
      const total = parseInt(contentLength, 10);
      const reader = response.body.getReader();
      await openFile(filename);
      let loaded = 0;
      const throttledProgress = throttled(resProgress, 100);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        loaded += value.byteLength;
        await writeFile(value);
        throttledProgress(loaded, total);
      }
      resProgress(total, total); // 100% done
      await closeFile();
      // make sure this is in-sync with CacheEntryMetadata
      await writeTextFile(
        metadataFileName,
        JSON.stringify({
          originalURL: url,
          originalSize: total,
          etag,
          ...metadataAdditional,
        })
      );
      return resOK();
    } else if (action === 'download-abort') {
      if (abortController) {
        abortController.abort();
      }
      return;
    }

    throw new Error('OPFS Worker: Invalid action', e.data);
  } catch (err) {
    return resErr(err);
  }
};
`,ir=`// Firefox resolves WebGPU promises (onSubmittedWorkDone, mapAsync) only on a 100 ms timer: https://bugzilla.mozilla.org/show_bug.cgi?id=1870699
// A read back of a WebGPU canvas makes Firefox poll the device at once, and the poll also resolves our pending promises.
// So after each wait starts, we draw a 1x1 WebGPU canvas into a 2D canvas. See "Patches" in README-dev.md
(() => {
  if (
    typeof GPUAdapter === 'undefined' ||
    !/Firefox\\//.test(navigator.userAgent)
  ) {
    return;
  }

  let device = null;
  let gpuCanvas = null;
  let gpuCtx = null;
  let ctx2d = null;

  const requestDevice = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...args) {
    device = await requestDevice.apply(this, args);
    return device;
  };

  const poll = () => {
    if (!device) {
      return;
    }
    try {
      if (!gpuCanvas) {
        gpuCanvas = new OffscreenCanvas(1, 1);
        gpuCtx = gpuCanvas.getContext('webgpu');
        gpuCtx.configure({
          device,
          format: navigator.gpu.getPreferredCanvasFormat(),
          alphaMode: 'opaque',
        });
        ctx2d = new OffscreenCanvas(1, 1).getContext('2d');
      }
      // without new work on the canvas, Firefox gives the last frame and does not poll
      const encoder = device.createCommandEncoder();
      encoder
        .beginRenderPass({
          colorAttachments: [
            {
              view: gpuCtx.getCurrentTexture().createView(),
              loadOp: 'clear',
              storeOp: 'store',
            },
          ],
        })
        .end();
      device.queue.submit([encoder.finish()]);
      ctx2d.drawImage(gpuCanvas, 0, 0);
    } catch (e) {
      // stop polling, the waits use the 100 ms timer again
      console.warn('wllama: WebGPU poll patch disabled:', e);
      device = null;
    }
  };

  const onSubmittedWorkDone = GPUQueue.prototype.onSubmittedWorkDone;
  GPUQueue.prototype.onSubmittedWorkDone = function (...args) {
    const promise = onSubmittedWorkDone.apply(this, args);
    poll();
    return promise;
  };

  const mapAsync = GPUBuffer.prototype.mapAsync;
  GPUBuffer.prototype.mapAsync = function (...args) {
    const promise = mapAsync.apply(this, args);
    poll();
    return promise;
  };
})();
`,ar=`// transport for ggml-rpc between wasm instances, see cpp/wllama-rpc-transport.cpp
// this code runs in the main worker and in the pthread workers: on the client, ggml-rpc does its I/O in its own thread

// a channel links the client wasm to one server wasm, see cpp/wllama-rpc-transport.cpp
// int32 header: connection id, closed connection id, head and tail of the client->server and server->client rings,
// accepted connection id, and a flag set when the server is gone
const RPC_CONN = 0;
const RPC_CLOSED = 1;
const RPC_RING_IDX = [2, 3, 4, 5];
const RPC_ACCEPTED = 6;
const RPC_FAILED = 7;
const RPC_HEADER_BYTES = 64;
const RPC_WAIT_MS = 100;
const rpcChannels = {}; // port -> channel

// main worker: Module.wasmMemory; pthread worker: the emscripten global wasmMemory
const rpcHeapU8 = () =>
  new Uint8Array(
    (typeof wasmMemory !== 'undefined' ? wasmMemory : Module.wasmMemory).buffer
  );

const rpcSetChannels = (channels) => {
  for (const { port, sab, role } of channels) {
    const cap = (sab.byteLength - RPC_HEADER_BYTES) / 2; // power of 2
    const c2s = {
      head: 2,
      tail: 3,
      data: new Uint8Array(sab, RPC_HEADER_BYTES, cap),
    };
    const s2c = {
      head: 4,
      tail: 5,
      data: new Uint8Array(sab, RPC_HEADER_BYTES + cap, cap),
    };
    rpcChannels[port] = {
      hdr: new Int32Array(sab, 0, RPC_HEADER_BYTES / 4),
      cap,
      tx: role === 'client' ? c2s : s2c,
      rx: role === 'client' ? s2c : c2s,
      served: 0,
    };
  }
};

const rpcIsOpen = (ch, conn) =>
  Atomics.load(ch.hdr, RPC_CONN) === conn &&
  Atomics.load(ch.hdr, RPC_CLOSED) !== conn &&
  Atomics.load(ch.hdr, RPC_FAILED) === 0;

const rpcWakeAll = (hdr) => {
  for (const i of [RPC_CONN, ...RPC_RING_IDX, RPC_ACCEPTED]) {
    Atomics.notify(hdr, i);
  }
};

const _wllama_rpc_has = (port) => (rpcChannels[port] ? 1 : 0);

// server: wait for the next connection from the client
// the previous connection is done here, so the rings are reset here and not by the client:
// otherwise the server could still read the new connection's data for the previous one
const _wllama_rpc_accept = (port) => {
  const ch = rpcChannels[port];
  if (!ch) return 0;
  while (true) {
    const conn = Atomics.load(ch.hdr, RPC_CONN);
    if (conn > ch.served) {
      ch.served = conn;
      for (const i of RPC_RING_IDX) Atomics.store(ch.hdr, i, 0);
      Atomics.store(ch.hdr, RPC_ACCEPTED, conn);
      Atomics.notify(ch.hdr, RPC_ACCEPTED);
      return conn;
    }
    Atomics.wait(ch.hdr, RPC_CONN, conn, RPC_WAIT_MS);
  }
};

// client: start a new connection, and wait for the server to accept it (it resets the rings)
const _wllama_rpc_connect = (port) => {
  const ch = rpcChannels[port];
  if (!ch) return 0;
  const conn = Atomics.add(ch.hdr, RPC_CONN, 1) + 1;
  // the server can be waiting for data of the previous connection
  rpcWakeAll(ch.hdr);
  while (true) {
    if (Atomics.load(ch.hdr, RPC_FAILED) !== 0) return 0;
    const accepted = Atomics.load(ch.hdr, RPC_ACCEPTED);
    // a newer connection was accepted: this one is already closed
    if (accepted >= conn) return accepted === conn ? conn : 0;
    Atomics.wait(ch.hdr, RPC_ACCEPTED, accepted, RPC_WAIT_MS);
  }
};

// head and tail count bytes and wrap at 2^31, (head - tail) | 0 is still the used size
const _wllama_rpc_send = (port, conn, ptr, size) => {
  const ch = rpcChannels[port];
  const { hdr, cap, tx } = ch;
  let done = 0;
  while (done < size) {
    if (!rpcIsOpen(ch, conn)) return 0;
    const head = Atomics.load(hdr, tx.head);
    const tail = Atomics.load(hdr, tx.tail);
    const free = cap - ((head - tail) | 0);
    if (free === 0) {
      Atomics.wait(hdr, tx.tail, tail, RPC_WAIT_MS);
      continue;
    }
    const pos = head & (cap - 1);
    const n = Math.min(free, size - done, cap - pos);
    tx.data.set(rpcHeapU8().subarray(ptr + done, ptr + done + n), pos);
    Atomics.store(hdr, tx.head, (head + n) | 0);
    Atomics.notify(hdr, tx.head);
    done += n;
  }
  return 1;
};

const _wllama_rpc_recv = (port, conn, ptr, size) => {
  const ch = rpcChannels[port];
  const { hdr, cap, rx } = ch;
  let done = 0;
  while (done < size) {
    const head = Atomics.load(hdr, rx.head);
    const tail = Atomics.load(hdr, rx.tail);
    const used = (head - tail) | 0;
    if (used === 0) {
      if (!rpcIsOpen(ch, conn)) return 0;
      Atomics.wait(hdr, rx.head, head, RPC_WAIT_MS);
      continue;
    }
    const pos = tail & (cap - 1);
    const n = Math.min(used, size - done, cap - pos);
    rpcHeapU8().set(rx.data.subarray(pos, pos + n), ptr + done);
    Atomics.store(hdr, rx.tail, (tail + n) | 0);
    Atomics.notify(hdr, rx.tail);
    done += n;
  }
  return 1;
};

const _wllama_rpc_close = (port, conn) => {
  const ch = rpcChannels[port];
  if (!ch) return;
  Atomics.store(ch.hdr, RPC_CLOSED, conn);
  rpcWakeAll(ch.hdr);
};

// server: the wasm failed, so the client fails its pending and next calls instead of waiting forever
const rpcFailAll = () => {
  for (const ch of Object.values(rpcChannels)) {
    Atomics.store(ch.hdr, RPC_FAILED, 1);
    rpcWakeAll(ch.hdr);
  }
};

// pthread workers get the channels as their first message, see the Worker wrapper in llama-cpp.js
self.addEventListener('message', (e) => {
  if (e.data?.cmd === 'wllamaRpc') {
    rpcSetChannels(e.data.channels);
    e.stopImmediatePropagation();
  }
});
`,or=/* @__PURE__ */ new WeakMap,sr=e=>or.get(e),cr=class{isSupported(){return typeof navigator<`u`&&`storage`in navigator&&!!navigator.storage?.getDirectory}read(e){return C(this,null,function*(){try{let t=yield(yield(yield N()).getFileHandle(e)).getFile();return or.set(t,[lr,e]),t}catch{return null}})}write(e,t,n,r=0){return C(this,null,function*(){let n=yield ur(e,r),i=t.getReader();try{for(;;){let{done:e,value:t}=yield i.read();if(e)break;yield n.write(t)}}finally{yield n.close()}})}canWriteAt(){return!0}openWriter(e,t){return C(this,null,function*(){let n=yield ur(e,t),r=Promise.resolve(),i=e=>r=r.then(e,e);return{write:(e,t)=>i(()=>n.writeAt(e,t)),close:()=>i(()=>n.close())}})}getSize(e){return C(this,null,function*(){try{return(yield(yield(yield N()).getFileHandle(e)).getFile()).size}catch{return-1}})}list(){return C(this,null,function*(){let e=yield N(),t=[];try{for(var n=E(e.entries()),r,i,a;r=!(i=yield n.next()).done;r=!1){let[e,n]=i.value;if(n.kind===`file`){let r=yield n.getFile();t.push({key:e,size:r.size})}}}catch(e){a=[e]}finally{try{r&&(i=n.return)&&(yield i.call(n))}finally{if(a)throw a[0]}}return t})}delete(e){return C(this,null,function*(){try{yield(yield N()).removeEntry(e)}catch(e){if(e?.name!==`NotFoundError`)throw e}})}},lr=`cache`;function N(){return C(this,null,function*(){return(yield navigator.storage.getDirectory()).getDirectoryHandle(lr,{create:!0})})}function ur(e,t){return C(this,null,function*(){let n=cn(rr),r,i;n.onmessage=e=>{e.data.ok?r(null):e.data.err&&i(e.data.err)},n.onerror=e=>i?.(e.message??e);let a=e=>new Promise((t,a)=>{r=t,i=a,n.postMessage(e,sn()?void 0:{transfer:`buf`in e&&e.buf?[e.buf.buffer]:[]})});return yield a({action:`open`,filename:e,offset:t}),{write:e=>a({action:`write`,buf:e}),writeAt:(e,t)=>a({action:`write-at`,buf:t,pos:e}),close:()=>C(this,null,function*(){yield a({action:`close`}),n.terminate()})}})}var dr=`fs.read_req`,ei=`wllama_js`,ti=`
if (!WebAssembly.Suspending) {
  // JSPI not available - stubs that keep the import/export tables valid.
  // Suspending wraps imports: identity is fine since async imports won't be called.
  WebAssembly.Suspending = function (fn) {
    // console.log(fn.toString());
    return fn;
  };
  // promising wraps exports: must return a Promise so ccall's ret.then() works.
  WebAssembly.promising = function (fn) {
    return function (...args) {
      try {
        return Promise.resolve(fn(...args));
      } catch (e) {
        return Promise.reject(e);
      }
    };
  };
}
`,ni=class{constructor(e,t,n,r){S(this,`resources`),S(this,`logger`),S(this,`suppressNativeLog`),S(this,`taskQueue`,[]),S(this,`taskId`,1),S(this,`resultQueue`,[]),S(this,`busy`,!1),S(this,`exited`,!1),S(this,`failure`),S(this,`exitCtrl`,new AbortController),S(this,`worker`),S(this,`multiThread`),S(this,`nbThread`),S(this,`useAsyncFile`),S(this,`fileBlobs`,/* @__PURE__ */ new Map),this.resources=e,this.nbThread=t,this.multiThread=t>0,this.logger=r,this.suppressNativeLog=n,this.useAsyncFile=un(e.compat)}compileWasm(){return C(this,null,function*(){let e=this.resources.wasmPath,t=()=>fetch(e,{credentials:`same-origin`,signal:this.exitCtrl.signal});if(typeof WebAssembly.compileStreaming==`function`)try{return yield WebAssembly.compileStreaming(t())}catch(e){this.throwIfExited(),this.logger.warn(`wasm streaming compile failed: ${e}; falling back to ArrayBuffer instantiation`)}let n=yield t();if(!n.ok)throw Error(`Failed to fetch wasm from ${e}`);return yield WebAssembly.compile(yield n.arrayBuffer())})}getModuleCode(e){return C(this,null,function*(){let t;if(!this.resources.jsPath)return this.getEmbeddedModuleCode(e);if(this.resources.jsPath.code)t=this.resources.jsPath.code;else if(j(this.resources.jsPath)){let e=yield fetch(this.resources.jsPath,{signal:this.exitCtrl.signal});if(!e.ok)throw Error(`Failed to fetch worker code from ${this.resources.jsPath}`);t=yield e.text()}else throw Error(`No JS code provided for worker`);return t.includes(`var Module`)?t:(this.logger.warn(`The worker JS has no emscripten code, using the JS embedded in the wasm file. The "worker" option of setCompat() is no longer needed.`),this.getEmbeddedModuleCode(e))})}getEmbeddedModuleCode(e){let t=WebAssembly.Module.customSections(e,ei);if(t.length===0)throw Error(`The wasm file "${this.resources.wasmPath}" does not contain the JS code ("${ei}" section). Make sure the wasm file comes from the same version of wllama.`);return new TextDecoder().decode(t[0])}throwIfExited(){if(this.exited)throw new L(`The model was unloaded`,`model_not_loaded`)}moduleInit(e,t){return C(this,null,function*(){let n,r;try{n=yield this.compileWasm(),r=ti+(yield this.getModuleCode(n))}catch(e){throw this.throwIfExited(),e}this.throwIfExited(),this.resources.noWebGPU&&(r=`try{Object.defineProperty(WorkerNavigator.prototype,"gpu",{get:()=>({requestAdapter:async()=>null})});}catch(e){}`+r);let i=r.replace(`var Module`,`var ___Module`),a={pathConfig:{"wllama.wasm":this.resources.wasmPath},nbThread:this.nbThread,compat:this.resources.compat},o=[`const RUN_OPTIONS = ${JSON.stringify(a)};`,ir,`function wModuleInit() { ${i}; return Module; }`,ar,nr].join(`;

`);this.worker=cn(o),this.worker.onmessage=this.onRecvMsg.bind(this),this.worker.onerror=e=>{let t=typeof e.message==`string`&&e.message?e.message:`Wllama worker failed`;this.abort(t,``),this.logger.error(e)};let s=yield this.pushTask({verb:`module.init`,args:[new Blob([ar,`;
`,r],{type:`text/javascript`}),this.useAsyncFile,n,t],callbackId:this.taskId++});for(let t of e)yield this.fileAdd(t.name,t.blob.size,this.useAsyncFile?void 0:t.blob,this.useAsyncFile?sr(t.blob):void 0),this.useAsyncFile&&this.fileBlobs.set(t.name,t.blob);return s})}wllamaStart(){return C(this,null,function*(){let e=yield this.pushTask({verb:`wllama.start`,args:[],callbackId:this.taskId++});return this.parseResult(e)})}wllamaAction(e,t){return C(this,null,function*(){let n=function(e){let t=de[e._name];if(!t)throw Error(`Unknown message name: ${e._name}`);let n=[],r=e=>{let t=/* @__PURE__ */ new ArrayBuffer(4);new DataView(t).setUint32(0,e,!0),n.push(new Uint8Array(t))},i=e=>{let t=/* @__PURE__ */ new ArrayBuffer(4);new DataView(t).setInt32(0,e,!0),n.push(new Uint8Array(t))},a=e=>{let t=/* @__PURE__ */ new ArrayBuffer(4);new DataView(t).setFloat32(0,e,!0),n.push(new Uint8Array(t))},o=e=>{r(+!!e)},s=e=>{let t=new TextEncoder().encode(e);r(t.byteLength),n.push(t)},c=e=>{r(e.byteLength),n.push(e)},l=(e,t)=>{r(e.length);for(let n of e)t(n)};n.push(A),r(ue);{let t=new TextEncoder().encode(e._name);n.push(t)}for(let n of t.fields){let t=e[n.name];if(!n.isNullable&&t==null)throw Error(`${e._name}: Expect field ${n.name} to be non-nullable`);if(t==null)r(et);else switch(r(tt[n.type]),n.type){case`str`:s(t);break;case`int`:i(t);break;case`float`:a(t);break;case`bool`:o(t);break;case`raw`:c(t);break;case`arr_str`:l(t,s);break;case`arr_int`:l(t,i);break;case`arr_float`:l(t,a);break;case`arr_bool`:l(t,o);break;case`arr_raw`:l(t,c)}}let u=n.reduce((e,t)=>e+t.byteLength,0),d=new Uint8Array(u),f=0;for(let e of n)d.set(e,f),f+=e.byteLength;return d}(t),r=function(e){let t=0,n=new DataView(e.buffer),r=()=>{let e=n.getUint32(t,!0);return t+=4,e},i=()=>{let e=n.getInt32(t,!0);return t+=4,e},a=()=>{let e=n.getFloat32(t,!0);return t+=4,e},o=()=>r()!==0,s=n=>{let i=n??r(),a=new TextDecoder().decode(e.slice(t,t+i));return t+=i,a},c=()=>{let n=r(),i=e.slice(t,t+n);return t+=n,i},l=e=>{let t=r(),n=Array(t);for(let r=0;r<t;r++)n[r]=e();return n},u=()=>null,d=e=>{switch(e.type){case`str`:return s();case`int`:return i();case`float`:return a();case`bool`:return o();case`raw`:return c();case`arr_str`:return l(s);case`arr_int`:return l(i);case`arr_float`:return l(a);case`arr_bool`:return l(o);case`arr_raw`:return l(c);case`null`:return u()}},f=e[0]===A[0]&&e[1]===A[1]&&e[2]===A[2]&&e[3]===A[3];if(t+=4,!f)throw Error(`Invalid magic number`);if(r()!==ue)throw Error(`Invalid version number`);let p=s(8),m=de[p];if(!m)throw Error(`Unknown message name: ${p}`);let h={_name:p};for(let e of m.fields){let t=r();if(t===et){if(!e.isNullable)throw Error(`${p}: Expect field ${e.name} to be non-nullable`);h[e.name]=null}else{if(t!==tt[e.type])throw Error(`${p}: Expect field ${e.name} to have type ${e.type}`);h[e.name]=d(e)}}return h}(yield this.pushTask({verb:`wllama.action`,args:[e,n],callbackId:this.taskId++}));if(r._name===`erro_evt`)throw new L(r.message,`inference_error`);return r})}wllamaExit(){return C(this,null,function*(){this.worker&&this.worker.terminate(),this.exited=!0,this.exitCtrl.abort(),this.rejectAll(new L(`The model was unloaded`,`model_not_loaded`))})}rpcServe(e,t){return C(this,null,function*(){yield this.pushTask({verb:`rpc.serve`,args:[e,t],callbackId:this.taskId++})})}wllamaDebug(){return C(this,null,function*(){let e=yield this.pushTask({verb:`wllama.debug`,args:[],callbackId:this.taskId++});return JSON.parse(e)})}fileAdd(e,t,n,r){return C(this,null,function*(){yield this.pushTask({verb:`fs.add`,args:[e,t,n,r],callbackId:this.taskId++})})}fileReadResponse(e,t,n){return C(this,null,function*(){try{let r=this.fileBlobs.get(e);if(!r)throw Error(`blob not found for name="${e}"`);let i=yield r.slice(t,t+n).arrayBuffer();this.worker.postMessage({verb:`fs.read_res`,args:[i]},{transfer:[i]})}catch(e){this.logger.error(`fileReadResponse failed, terminating worker:`,e),this.abort(`File read failed: ${e}`,e.stack||``)}})}parseResult(e){let t=JSON.parse(e);if(t&&t.error)throw new no(`Unknown error, please see console.log`,``);return t}pushTask(e,t){return new Promise((n,r)=>{this.exited?r(new L(`The model was unloaded`,`model_not_loaded`)):this.failure?r(this.failure):(this.taskQueue.push({resolve:n,reject:r,param:e,buffers:t}),this.runTaskLoop())})}runTaskLoop(){return C(this,null,function*(){if(!this.busy){for(this.busy=!0;;){let e=this.taskQueue.shift();if(!e)break;this.resultQueue.push(e),this.worker.postMessage(e.param,sn()?void 0:{transfer:e.buffers??[]})}this.busy=!1}})}onRecvMsg(e){if(!e.data)return;let{verb:t,args:n}=e.data;if(t&&t.startsWith(`console.`)){if(this.suppressNativeLog)return;t.endsWith(`debug`)&&this.logger.debug(...n),t.endsWith(`log`)&&this.logger.log(...n),t.endsWith(`warn`)&&this.logger.warn(...n),t.endsWith(`error`)&&this.logger.error(...n);return}if(t===`signal.abort`){let[e,t,r,i]=n,a=(typeof t==`string`?t:typeof t?.message==`string`?t.message:`Wllama runtime aborted`).replace(`Build with -sASSERTIONS for more info.`,``),o=typeof r==`string`?r:``;e===`abort`&&(a=`(ABORT) ${a}`,o=o.replace(/\|/g,`
`)),this.abort(a,o,e!==`exception`);try{i&&this.logger.error(i),this.logger.error(`Stack trace (${e}):
`+o)}catch{}return}if(t===dr){let[e,t,r]=n;this.fileReadResponse(e,t,r).catch(()=>{});return}let{callbackId:r,result:i,err:a}=e.data;if(r){let e=this.resultQueue.findIndex(e=>e.param.callbackId===r);if(e!==-1){let t=this.resultQueue.splice(e,1)[0];a?t.reject(a):t.resolve(i)}else this.logger.error(`Cannot find waiting task with callbackId = ${r}`)}}abort(e,t,n=!0){var r;let i=new no(e.length==0?`(unknown error)`:e,t);n&&((r=this.worker)==null||r.terminate(),this.worker=void 0,this.failure??=i),this.rejectAll(i)}rejectAll(e){for(this.busy=!1;this.resultQueue.length>0;){let t=this.resultQueue.pop();if(!t)break;t.reject(e)}for(;this.taskQueue.length>0;){let t=this.taskQueue.pop();if(!t)break;t.reject(e)}}},ri=`https://huggingface.co`,ii=[`Q4_K_M`,`Q8_0`];function ai(e,t){let n=t.match(/^(.+)-(\d{5})-of-(\d{5})\.gguf$/i);if(!n)return t;let r=`${n[1]}-00001-of-${n[3]}.gguf`;return e.some(e=>e.path===r)?r:t}function oi(e,t,n){let r=e.filter(e=>{if(e.type!==`file`||!e.path.toLowerCase().endsWith(`.gguf`))return!1;let t=e.path.toLowerCase().includes(`mmproj`);return n?t:!t});if(r.length===0)return null;if(t){let e=t.toUpperCase(),n=r.find(t=>t.path.toUpperCase().includes(e));return n?ai(r,n.path):null}for(let e of ii){let t=r.find(t=>t.path.toUpperCase().includes(e));if(t)return ai(r,t.path)}return ai(r,r[0].path)}function si(e){return{algorithm:`SHA-256`,value:e}}var ci=class{constructor(){S(this,`notAllowed`,!1)}isSupported(){return!this.notAllowed&&typeof navigator<`u`&&typeof navigator.crossOriginStorage?.getFileHandle==`function`}read(e){return C(this,null,function*(){try{return(yield navigator.crossOriginStorage.getFileHandle(si(e))).getFile()}catch(e){return this.checkNotAllowed(e),null}})}write(e,t){return C(this,null,function*(){let n=yield(yield navigator.crossOriginStorage.getFileHandle(si(e),{create:!0,origins:`*`}).catch(e=>{throw this.checkNotAllowed(e),e})).createWritable(),r=t.getReader();try{for(;;){let{done:e,value:t}=yield r.read();if(e)break;yield n.write(t)}}finally{yield n.close()}})}getSize(e){return C(this,null,function*(){try{return(yield(yield navigator.crossOriginStorage.getFileHandle(si(e))).getFile()).size}catch(e){return this.checkNotAllowed(e),-1}})}checkNotAllowed(e){e?.name===`NotAllowedError`&&(this.notAllowed=!0)}list(){return C(this,null,function*(){throw Error(`not implemented`)})}delete(e){return C(this,null,function*(){throw Error(`not implemented`)})}},li=class{constructor(){S(this,`cos`,new ci),S(this,`priv`,new cr)}isSupported(){return this.priv.isSupported()}read(e,t){return C(this,null,function*(){if(t?.sha256&&this.cos.isSupported()){let e=yield this.cos.read(t.sha256);if(e)return e}return this.priv.read(e)})}write(e,t,n,r=0){return C(this,null,function*(){if(n?.sha256&&this.cos.isSupported()){if(r>0)throw Error(`COS backend cannot write at an offset`);try{yield this.cos.write(n.sha256,t);return}catch(e){if(this.cos.isSupported())throw e}}yield this.priv.write(e,t,void 0,r)})}canWriteAt(e){return!(e?.sha256&&this.cos.isSupported())}openWriter(e,t,n){if(!this.canWriteAt(n))throw Error(`COS backend cannot write at an offset`);return this.priv.openWriter(e,t)}getSize(e,t){return C(this,null,function*(){if(t?.sha256&&this.cos.isSupported()){let e=yield this.cos.getSize(t.sha256);if(e!==-1)return e}return this.priv.getSize(e)})}list(){return C(this,null,function*(){return this.priv.list()})}delete(e){return C(this,null,function*(){return this.priv.delete(e)})}},P=`__metadata__`,F=`__partial__`,ui=5,di=4,ea={partsMinSize:67108864,partSize:33554432,savePrefixEvery:268435456},ta=`polyfill_for_older_version`;function I(e){if(e&&e.sha256)return{sha256:e.sha256}}var na=class{constructor(e=[new li]){S(this,`sb`);for(let t of e)if(t.isSupported()){this.sb=t;return}throw Error(`No supported storage backend found`)}getNameFromURL(e){return C(this,null,function*(){return ca(e,``)})}write(e,t,n){return C(this,null,function*(){yield this.sb.write(e,t),yield this.writeMetadata(e,n)})}download(e){return C(this,arguments,function*(e,t={}){var n,r,i,a,o,s,c;(n=t.signal)==null||n.throwIfAborted();let l=yield ca(e,``),u=yield function(e,t,n){return C(this,null,function*(){if(n?.throwIfAborted(),!e.includes(`/resolve/`))return;let r=e.replace(`/resolve/`,`/raw/`);try{let e=(yield fetch(r,{headers:t,signal:n??null}).then(e=>e.text())).match(/^oid sha256:([0-9a-f]{64})$/m);return e?e[1]:void 0}catch{n?.throwIfAborted()}})}(e,t.headers??{},t.signal),d=u?{sha256:u}:void 0,f=0,p=``,m=yield this.sb.getSize(l,d),h=(r=this.sb).canWriteAt?.call(r,d)??!1;if(m!==-1){let n=yield this.readMetadata(l);if(n?.originalURL===e&&n.originalSize===m){let e=y(y({},n),t.metadataAdditional??{});JSON.stringify(e)!==JSON.stringify(n)&&(yield this.writeMetadata(l,e));return}let r=n?null:yield this.readMetadata(`${F}${l}`),o=Math.min(r?.contiguous??m,m);if(h&&r?.originalURL===e&&oa(r.etag)&&o<r.originalSize)f=o,p=r.etag;else{let n=yield fetch(e,y(y({method:`HEAD`},t.headers?{headers:t.headers}:{}),t.signal?{signal:t.signal}:{})),o=parseInt(n.headers.get(`content-length`)??`0`,10),s=aa(n.headers.get(`etag`)),c=r?.contiguous===void 0||r.contiguous===o;if(o>0&&o===m&&c){(i=t.signal)==null||i.throwIfAborted(),yield this.writeMetadata(l,y({originalURL:e,originalSize:o,etag:s,sha256:u},t.metadataAdditional??{}));return}(a=t.signal)==null||a.throwIfAborted(),yield this.sb.delete(l),yield this.sb.delete(`${P}${l}`)}}let g=t.retries??ui,v=t.progressCallback,b=0,x=0,S=0,w=f,T=f>0,E=f,D=h,O=ia(t.headers);for(;;){let n=!1;try{let r=yield fetch(e,y({headers:y(y({},O),f>0||D?{Range:`bytes=${f}-`}:{})},t.signal?{signal:t.signal}:{}));if(r.status===416&&f>0){f=0,T=!1;continue}if(!r.ok||!r.body)throw new ra(`Failed to fetch ${e}: HTTP ${r.status}`);let i=r.headers.get(`etag`)??``,a=sa(r);if(f>0){if((r.status!==206||i!==p||a?.start!==f)&&(f=0,T=!1,r.status===206)){yield r.body.cancel();continue}}else if(r.status===206&&!a){if(yield r.body.cancel(),!D)throw Error(`A partial response that cannot be checked: ${e}`);D=!1;continue}else if(r.status===206&&a&&a.start!==0)throw yield r.body.cancel(),Error(`Wrong range from the server: ${e}`);p=i,b=r.status===206?a?.total??0:parseInt(r.headers.get(`content-length`)??`0`,10),(T=h&&oa(p)&&b>0)&&f===0&&(yield this.sb.delete(l),yield this.writeMetadata(`${F}${l}`,{originalURL:e,originalSize:b,etag:p})),x=f;let s=t.connections??di;if(T&&r.status===206&&s>1&&b-f>=ea.partsMinSize&&this.sb.openWriter){let n=0;if(yield this.downloadParts({url:e,fileKey:l,hint:d,response:r,offset:f,total:b,etag:p,connections:s,options:t,onBytes:e=>{x+=e;let t=Date.now();v&&t-n>100&&(n=t,v({loaded:x,total:b}))},onPrefix:e=>E=e}),v?.({loaded:x,total:b}),x<b)throw Error(`Incomplete download: ${x} of ${b} bytes`);break}let c=0,u=new TransformStream({transform(e,t){if(x+=e.byteLength,v){let e=Date.now();e-c>100&&(c=e,v({loaded:x,total:b}))}t.enqueue(e)},flush(){v?.({loaded:x,total:b||x})}});if((o=t.signal)==null||o.throwIfAborted(),n=!0,yield this.sb.write(l,r.body.pipeThrough(u),d,f),b>0&&x<b)throw Error(`Incomplete download: ${x} of ${b} bytes`);break}catch(e){if(e instanceof ra||t.signal?.aborted||e?.name===`QuotaExceededError`||e?.name===`NoModificationAllowedError`)throw e;let r=T?yield this.sb.getSize(l,d):0,i=Math.min(r,n?x:E);if(E=i,i>w?(S=0,w=i):S++,g===0||S>g)throw e;f=Math.max(i,0),S>0&&(yield at(1e3*_(2,S-1)),(s=t.signal)==null||s.throwIfAborted())}}let k=y({originalURL:e,originalSize:b||x,etag:aa(p)},t.metadataAdditional??{});u&&(k.sha256=u),(c=t.signal)==null||c.throwIfAborted(),yield this.writeMetadata(l,k),yield this.sb.delete(`${P}${F}${l}`)})}downloadParts(e){return C(this,null,function*(){var t,n;let{url:r,fileKey:i,offset:a,total:o,etag:s}=e,c=ea.partSize,l=Math.ceil((o-a)/c),u=e=>[a+e*c,Math.min(o,a+(e+1)*c)],d=Promise.resolve(),f=e=>d=d.then(()=>this.writeMetadata(`${F}${i}`,{originalURL:r,originalSize:o,etag:s,contiguous:e}));yield f(a),e.onPrefix(a);let p=yield this.sb.openWriter(i,a,e.hint),m=new AbortController,h=()=>m.abort();(t=e.options.signal)==null||t.addEventListener(`abort`,h);let g=Array(l).fill(!1),_=0,v=a,x=t=>C(this,null,function*(){for(g[t]=!0;_<l&&g[_];)_++;let n=Math.min(o,a+_*c);e.onPrefix(n),n-v>=ea.savePrefixEvery&&(v=n,yield f(n))}),S=(t,n,r)=>C(this,null,function*(){let i=t.getReader(),a=()=>i.cancel().catch(()=>{});m.signal.addEventListener(`abort`,a);let o=n;try{for(;o<r;){let{done:t,value:n}=yield i.read();if(t&&m.signal.aborted)throw new DOMException(`Aborted`,`AbortError`);if(t)throw Error(`Incomplete part: ${o} of ${r} bytes`);let a=Math.min(n.byteLength,r-o);yield p.write(o,n.subarray(0,a)),o+=a,e.onBytes(a)}}finally{m.signal.removeEventListener(`abort`,a),i.cancel().catch(()=>{})}}),w=1,T=()=>C(this,null,function*(){for(var t;w<l;){let n=w++,[i,a]=u(n),c=yield fetch(r,{headers:b(y({},ia(e.options.headers)),{Range:`bytes=${i}-${a-1}`}),signal:m.signal});if(c.status!==206||!c.body||(c.headers.get(`etag`)??``)!==s||sa(c)?.start!==i||sa(c)?.total!==o)throw(t=c.body)==null||t.cancel().catch(()=>{}),Error(`The file changed on the server or the range is not supported: ${r}`);yield S(c.body,i,a),yield x(n)}}),E=[C(this,null,function*(){yield S(e.response.body,...u(0)),yield x(0),yield T()}),...Array.from({length:e.connections-1},T)].map(e=>e.catch(e=>{throw m.abort(),e})),D=yield Promise.allSettled(E);(n=e.options.signal)==null||n.removeEventListener(`abort`,h),yield p.close();let O=D.flatMap(e=>e.status===`rejected`?[e.reason]:[]);if(O.length>0)throw e.options.signal?.aborted?e.options.signal.reason:O.find(e=>e?.name!==`AbortError`)??O[0]})}open(e){return C(this,null,function*(){let t=I(yield this.getMetadata(e)),n=yield this.sb.read(e,t);if(n)return n;let r=yield ca(e,``),i=I(yield this.getMetadata(r));return this.sb.read(r,i)})}getSize(e){return C(this,null,function*(){let t=I(yield this.getMetadata(e));return this.sb.getSize(e,t)})}getMetadata(e){return C(this,null,function*(){let t=yield this.readMetadata(e);if(t)return t;let n=yield this.sb.getSize(e);return n>0?{etag:ta,originalSize:n,originalURL:``}:null})}readMetadata(e){return C(this,null,function*(){let t=yield this.sb.read(`${P}${e}`);if(!t)return null;try{return yield new Response(t).json()}catch{return null}})}list(){return C(this,null,function*(){let e=yield this.sb.list(),t={};for(let{key:n}of e)if(n.startsWith(P)){let e=yield this.sb.read(n);if(e){let r=yield new Response(e).json().catch(()=>null);t[n.slice(P.length)]=r}}let n=[];for(let{key:r,size:i}of e)r.startsWith(P)||n.push({name:r,size:i,metadata:t[r]||{originalSize:i,originalURL:``,etag:``}});for(let[e,r]of Object.entries(t)){let t=I(r);if(!t||n.some(t=>t.name===e))continue;let i=yield this.sb.getSize(e,t);i!==-1&&n.push({name:e,size:i,metadata:r})}return n})}clear(){return C(this,null,function*(){yield this.deleteMany(()=>!0)})}delete(e){return C(this,null,function*(){let t=yield this.getNameFromURL(e);yield this.deleteMany(n=>n.name===e||n.name===t)})}deleteMany(e){return C(this,null,function*(){let t=yield this.list();for(let n of t)e(n)&&(yield this.sb.delete(n.name),yield this.sb.delete(`${P}${n.name}`),yield this.sb.delete(`${P}${F}${n.name}`))})}writeMetadata(e,t){return C(this,null,function*(){let n=new Blob([JSON.stringify(t)],{type:`text/plain`});yield this.sb.write(`${P}${e}`,n.stream())})}},ra=class extends Error{};function ia(e){return Object.fromEntries(Object.entries(e??{}).filter(([e])=>e.toLowerCase()!==`range`))}function aa(e){return(e||``).replace(/[^A-Za-z0-9]/g,``)}function oa(e){return!!e&&!e.startsWith(`W/`)}function sa(e){let t=/^bytes (\d+)-\d+\/(\d+|\*)$/.exec(e.headers.get(`content-range`)??``);return t?{start:parseInt(t[1],10),total:t[2]===`*`?0:parseInt(t[2],10)}:null}function ca(e,t){return C(this,null,function*(){let n=yield crypto.subtle.digest(`SHA-1`,new TextEncoder().encode(e));return`${t}${Array.from(new Uint8Array(n)).map(e=>e.toString(16).padStart(2,`0`)).join(``)}_${e.split(`/`).pop()}`})}var la=3,ua=class{constructor(e,t,n,r,i={}){S(this,`modelManager`),S(this,`url`),S(this,`mmprojUrl`),S(this,`draftUrl`),S(this,`loraUrls`),S(this,`size`),S(this,`files`),this.modelManager=e,this.url=t,this.mmprojUrl=n,this.draftUrl=i.draftUrl,this.loraUrls=i.loraUrls??[],r?(this.files=this.getAllFiles(r),this.size=ct(this.files.map(e=>e.metadata.originalSize))):(this.files=[],this.size=0)}open(){return C(this,null,function*(){if(this.size===-1)throw new L(`Model is deleted from the cache; Call ModelManager.downloadModel to re-download the model`,`load_error`);let e=[];for(let t of this.files){let n=yield this.modelManager.cacheManager.open(t.name);if(!n)throw Error(`Failed to open file ${t.name}; Hint: the model may be invalid, please refresh it`);e.push(n)}return e})}validate(){let e=this.getAllUrls().length;if(this.size===-1)return`deleted`;if(this.size<16||this.files.length!==e)return`invalid`;for(let e of this.files)if(!e.metadata||e.metadata.originalSize!==e.size)return`invalid`;return`valid`}refresh(){return C(this,arguments,function*(e={}){let t=this.getAllUrls(),n=t.map((e,t)=>({url:e,index:t}));this.modelManager.logger.debug(`Downloading model files:`,t);let r=this.modelManager.params.parallelDownloads??la,i=yield this.getTotalDownloadSize(t,e),a=[],o=()=>C(this,null,function*(){for(;n.length>0;){let t=n.shift();if(!t)break;yield this.modelManager.cacheManager.download(t.url,b(y({},e),{metadataAdditional:{originalURL:t.url,mmprojURL:this.mmprojUrl,draftURL:this.draftUrl,loraURLs:this.loraUrls.length?this.loraUrls:void 0},progressCallback:({loaded:n})=>{var r;a[t.index]=n,(r=e.progressCallback)==null||r.call(e,{loaded:ct(a),total:i})}}))}}),s=[];for(let e=0;e<r;e++)s.push(o()),a.push(0);if(yield Promise.all(s),this.files=this.getAllFiles(yield this.modelManager.cacheManager.list()),this.files.length!==t.length)throw Error(`Model file not found after download: ${this.url}`);this.size=this.files.reduce((e,t)=>e+t.metadata.originalSize,0)})}remove(){return C(this,null,function*(){this.files=this.getAllFiles(yield this.modelManager.cacheManager.list()),yield this.modelManager.cacheManager.deleteMany(e=>!!this.files.find(t=>t.name===e.name)),this.size=-1})}getAllUrls(){let e=[...da.parseModelUrl(this.url)];return this.mmprojUrl&&e.push(this.mmprojUrl),this.draftUrl&&e.push(this.draftUrl),e.push(...this.loraUrls),[...new Set(e)]}getAllFiles(e){let t=[];for(let n of this.getAllUrls()){let r=e.find(e=>e.metadata.originalURL===n);r&&t.push(r)}return t}getTotalDownloadSize(e){return C(this,arguments,function*(e,t={}){var n;return(n=t.signal)==null||n.throwIfAborted(),ct((yield Promise.all(e.map(e=>fetch(e,y(y({method:`HEAD`},t.headers?{headers:t.headers}:{}),t.signal?{signal:t.signal}:{}))))).map(e=>Number(e.headers.get(`content-length`)||`0`)))})}},da=class e{constructor(e={}){S(this,`cacheManager`),S(this,`params`),S(this,`logger`),this.cacheManager=e.cacheManager||new na,this.params=e,this.logger=e.logger||console}static parseModelUrl(e){if(Array.isArray(e))return e;let t=/-(\d{5})-of-(\d{5})\.gguf(?:\?.*)?$/,n=e.match(/\.gguf(\?.*)?$/)?.[1]??``,r=e.match(t);if(!r)return[e];let i=e.replace(t,``),a=r[2];return Array.from({length:Number(a)},(e,t)=>(t+1).toString().padStart(5,`0`)).map(e=>`${i}-${e}-of-${a}.gguf${n}`)}getModels(){return C(this,arguments,function*(t={}){let n=yield this.cacheManager.list(),r=[];for(let t of n){if(!t.metadata.originalURL)continue;let i=e.parseModelUrl(t.metadata.originalURL),a=t.metadata.mmprojURL,o=i.length===1||i[0]===t.metadata.originalURL,s=t.metadata.originalURL===t.metadata.draftURL||!!t.metadata.loraURLs?.includes(t.metadata.originalURL);o&&!s&&r.push(new ua(this,t.metadata.originalURL,a,n,{draftUrl:t.metadata.draftURL,loraUrls:t.metadata.loraURLs}))}return t.includeInvalid||(r=r.filter(e=>e.validate()===`valid`)),r})}downloadModel(e){return C(this,arguments,function*(e,t={}){let n=j(e)?{url:e}:e;if(!(e=>on.test(e))(n.url))throw new L(`Invalid model URL: ${n.url}; URL must ends with ".gguf"`,`download_error`);let r=new ua(this,n.url,n.mmprojUrl,void 0,{draftUrl:n.draftUrl,loraUrls:n.loraUrls});return r.validate()!==`valid`&&(yield r.refresh(t)),r})}getModelOrDownload(e){return C(this,arguments,function*(e,t={}){var n;let r=(yield this.getModels()).find(t=>t.url===e.url&&t.mmprojUrl===e.mmprojUrl&&t.draftUrl===e.draftUrl&&((e,t)=>e.length===t.length&&e.every((e,n)=>e===t[n]))(t.loraUrls,e.loraUrls??[]));return r?((n=t.progressCallback)==null||n.call(t,{loaded:r.size,total:r.size}),r):this.downloadModel(e,t)})}clear(){return C(this,null,function*(){yield this.cacheManager.clear()})}},eo={wasm:`https://cdn.jsdelivr.net/npm/@wllama/wllama-compat@4.1.0/wasm/wllama.wasm`},t=b(y({},console),{debug:()=>{}}),L=class extends Error{constructor(e,t=`unknown_error`){super(e),S(this,`type`),this.type=t}},R=class extends Error{constructor(){super(`Operation aborted`),S(this,`name`,`AbortError`)}},no=class extends Error{constructor(e,t){super(e),S(this,`name`,`RuntimeError`),S(this,`stack`),this.stack=t}},ro=e=>{let t=new Int16Array(e.length);for(let n=0;n<e.length;n++)t[n]=Math.max(-1,Math.min(1,e[n]))*32767;let n=new Uint8Array(t.buffer),r=``;for(let e=0;e<n.length;e+=32768)r+=String.fromCharCode(...n.subarray(e,e+32768));return btoa(r)},io=8,ao=20,oo=class{constructor(e,t){this.proxy=e,this.reqId=t,S(this,`closed`,!1),S(this,`pending`,[]),S(this,`wakeUp`,()=>{}),S(this,`sent`,!1)}send(e){return C(this,null,function*(){if(!(yield this.proxy.wllamaAction(`realtime_send`,{_name:`rtsd_req`,req_id:this.reqId,data_json:JSON.stringify(e)})).success)throw new L(`Realtime session is closed`,`inference_error`);this.sent=!0,this.wakeUp()})}appendAudio(e){return C(this,null,function*(){yield this.send({type:`input_audio_buffer.append`,audio:ro(e)})})}events(){return T(this,null,function*(){let e=0;for(;this.pending.length>0||!this.closed;){if(this.pending.length>0){yield this.pending.shift();continue}let t=yield new w(this.proxy.wllamaAction(`get_result`,{_name:`gres_req`,req_id:this.reqId}));t.has_more||(this.closed=!0),this.sent&&(this.sent=!1,e=0),t.data_json?(e=0,this.pending.push(...JSON.parse(t.data_json))):++e>io&&(yield new w(new Promise(e=>{let t=setTimeout(e,ao);this.wakeUp=()=>{clearTimeout(t),e()}})))}})}close(){return C(this,null,function*(){this.closed||(this.closed=!0,this.pending=[],this.wakeUp(),yield this.proxy.wllamaAction(`cancel`,{_name:`cncl_req`,req_id:this.reqId}))})}},n=class e{constructor(e,t={}){if(S(this,`cacheManager`),S(this,`modelManager`),S(this,`compat`,null),S(this,`proxy`,null),S(this,`rpcWorkers`,[]),S(this,`exitCount`,0),S(this,`config`),S(this,`pathConfig`),S(this,`useMultiThread`,!1),S(this,`nbThreads`,1),S(this,`useEmbeddings`,!1),S(this,`useRerank`,!1),S(this,`loadedContextInfo`,null),S(this,`seed`),S(this,`bosToken`,-1),S(this,`eosToken`,-1),S(this,`eotToken`,-1),S(this,`eogTokens`,/* @__PURE__ */ new Set),S(this,`addBosToken`,!1),S(this,`addEosToken`,!1),S(this,`mediaMarker`),S(this,`chatTemplate`),S(this,`metadata`),S(this,`hasEncoder`,!1),S(this,`decoderStartToken`,-1),S(this,`chatTemplateKwargs`,{}),C(void 0,null,function*(){if(!(yield C(void 0,null,function*(){return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,8,1,6,0,6,64,25,11,11]))})))throw Error(`WebAssembly runtime does not support exception handling`);if(!(yield C(void 0,null,function*(){return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))})))throw Error(`WebAssembly runtime does not support SIMD`)}),!e)throw new L(`AssetsPathConfig is required`);this.pathConfig=e,this.config=t,this.cacheManager=t.cacheManager??new na,this.modelManager=t.modelManager??new da({cacheManager:this.cacheManager,logger:t.logger??console,parallelDownloads:t.parallelDownloads,allowOffline:t.allowOffline}),this.setCompat(`default`)}logger(){return this.config.logger??console}checkModelLoaded(){if(!this.isModelLoaded())throw new L(`loadModel() is not yet called`,`model_not_loaded`)}static getLibllamaVersion(){return tr}setCompat(e,t){this.compat=e==="default"?eo:e}isModelLoaded(){return!!this.proxy&&!!this.metadata}getBOS(){return this.bosToken}getEOS(){return this.eosToken}getEOT(){return this.eotToken}isTokenEOG(e){return e===this.eosToken||e===this.eotToken||this.eogTokens.has(e)}getDecoderStartToken(){return this.decoderStartToken}getModelMetadata(){return this.checkModelLoaded(),this.metadata}isMultithread(){return this.checkModelLoaded(),this.useMultiThread}getNumThreads(){return this.checkModelLoaded(),this.useMultiThread?this.nbThreads:1}isEncoderDecoderArchitecture(){return this.checkModelLoaded(),this.hasEncoder}mustAddBosToken(){return this.checkModelLoaded(),this.addBosToken}mustAddEosToken(){return this.checkModelLoaded(),this.addEosToken}getChatTemplate(){return this.checkModelLoaded(),this.chatTemplate??null}isSupportWebGPU(){return nn()}loadModelFromUrl(e){return C(this,arguments,function*(e,t={}){let n=j(e)?{url:e}:e,r=t.useCache??!0?yield this.modelManager.getModelOrDownload(n,t):yield this.modelManager.downloadModel(n,t);return yield this.loadModel(r,t)})}loadModelFromHF(e){return C(this,arguments,function*(e,t={}){let n=yield function(e){return C(this,null,function*(){let{repo:t,file:n,quant:r,mmprojFile:i,mmprojQuant:a,hfToken:o}=e,s=!n||a!==void 0&&!i?yield function(e,t){return C(this,null,function*(){let n=`${ri}/api/models/${e}/tree/main?recursive=true`,r={Accept:`application/json`};t&&(r.Authorization=`Bearer ${t}`);let i=yield fetch(n,{headers:r});if(!i.ok){let e=i.statusText;try{e=(yield i.json()).error??e}catch{}throw Error(`HF API error (${i.status}): ${e}`)}return i.json()})}(t,o):[],c=n??oi(s,r,!1);if(!c)throw Error(`No GGUF file found in repo "${t}"`);let l={url:`${ri}/${t}/resolve/main/${c}`};if(i||a!==void 0){let e=i??oi(s,a,!0);e&&(l.mmprojUrl=`${ri}/${t}/resolve/main/${e}`)}if(o){let e=new URLSearchParams({token:o});l.url+=`?${e}`,l.mmprojUrl&&(l.mmprojUrl+=`?${e}`)}return l})}(e);return yield this.loadModelFromUrl(n,t)})}loadModel(t){return C(this,arguments,function*(t,n={}){let r;if(t instanceof ua){let e=t;r=yield e.open();let i=e.draftUrl?e.files.findIndex(t=>t.metadata.originalURL===e.draftUrl):-1;if(i>=0){let[e]=r.splice(i,1);n=b(y({},n),{spec_draft_model:n.spec_draft_model??e})}}else r=[...t];if(r.some(e=>e.size===0))throw new L(`Input model (or splits) must be non-empty Blob or File`,`load_error`);if(!this.pathConfig.default)throw new L(`"default" is missing from pathConfig`,`load_error`);if(this.proxy)throw new L(`Module is already initialized`,`load_error`);let i=yield tn(),a=Math.floor((navigator.hardwareConcurrency||1)/2),o=n.n_threads??a;this.nbThreads=o,this.useMultiThread=i&&o>1;let s=(n.lora_adapters??[]).map(e=>y({},e)),c=s.flatMap(e=>e.blob?[e.blob]:[]),l;try{l=yield en(r,n.spec_draft_model instanceof Blob?n.spec_draft_model:void 0,c)}catch(e){throw new L(e.message,`load_error`)}let u=0,d=[...s.map(e=>{let t=e.blob?`/models/${l.loras[u++].name}`:e.path;if(!t)throw new L(`A LoRA adapter needs a path or a blob`,`load_error`);return{path:t,scale:e.scale??1}}),...l.loras.slice(c.length).map(e=>({path:`/models/${e.name}`,scale:1}))],f=this.getWorkerResources();n.n_gpu_layers===0?f.noWebGPU=!0:an()&&nn()&&(f.compat||M())&&this.logger().warn(`WebGPU on Firefox is slower than on other browsers, due to a Firefox bug (https://bugzilla.mozilla.org/show_bug.cgi?id=1870699). wllama works around most of it, see https://github.com/ngxson/wllama/issues/296`);let p=this.pickRpcWorkers(n,f),m=n.rpc_workers===void 0?this.autoRpcMemMax(l.llm,f):void 0;this.proxy=new ni(f,this.useMultiThread?o:0,this.config.suppressNativeLog??!1,this.logger());let h=n.log_level??2;this.config.suppressNativeLog&&(h=9999);let g=this.proxy,_=[],v=()=>C(this,null,function*(){if(this.proxy===g)yield this.exit();else{yield g.wllamaExit();for(let e of _)yield e.wllamaExit()}}),x;try{let t=yield this.startRpcWorkers(p,f,_);yield g.moduleInit(l.all,t),this.logger().debug(`Calling wllamaStart...`);let r=yield g.wllamaStart();if(!r.success)throw new L(`Error while calling start function, result = ${r}`);if(yield this.checkWasmVersion(r.version),this.logger().debug(`Loading model...`),!(x=yield g.wllamaAction(`load`,{_name:`load_req`,log_level:h,use_mmap:!1,use_mlock:!1,n_gpu_layers:n.n_gpu_layers??99999,token_embd_on_gpu:n.token_embd_on_gpu??!0,moe_cpu:n.moe_cpu,moe_disk:n.moe_disk,moe_cache_mib:n.moe_cache_mib,rpc_mem_max:m,n_ctx:n.n_ctx??1024,n_threads:this.useMultiThread?o:1,n_ctx_auto:!1,mmproj_path:l.mmproj?`/models/${lt}`:void 0,model_paths:l.llm.map(e=>`models/${e.name}`),embeddings:n.embeddings,offload_kqv:n.offload_kqv,n_batch:n.n_batch,n_ubatch:n.n_ubatch,n_ctx_checkpoints:n.n_ctx_checkpoints,checkpoint_min_step:n.checkpoint_min_step,pooling_type:n.pooling_type,rope_scaling_type:n.rope_scaling_type,rope_freq_base:n.rope_freq_base,rope_freq_scale:n.rope_freq_scale,yarn_ext_factor:n.yarn_ext_factor,yarn_attn_factor:n.yarn_attn_factor,yarn_beta_fast:n.yarn_beta_fast,yarn_beta_slow:n.yarn_beta_slow,yarn_orig_ctx:n.yarn_orig_ctx,cache_type_k:n.cache_type_k,cache_type_v:n.cache_type_v,n_parallel:n.n_parallel??4,kv_unified:n.kv_unified??!0,flash_attn:n.flash_attn,swa_full:n.swa_full,chat_template:n.chat_template,jinja:n.jinja,reasoning:n.reasoning,image_min_tokens:n.image_min_tokens,image_max_tokens:n.image_max_tokens,warmup:n.warmup,no_kv_offload:n.no_kv_offload,mmproj_offload:n.mmproj_offload,cont_batching:n.cont_batching,n_keep:n.n_keep,ctx_shift:n.ctx_shift,cache_idle_slots:n.cache_idle_slots,n_cache_reuse:n.n_cache_reuse,lora_paths:d.length?d.map(e=>e.path):void 0,lora_scales:d.length?d.map(e=>e.scale??1):void 0,lora_init_without_apply:n.lora_init_without_apply,spec_draft_model:l.draft?`/models/${ut}`:n.spec_draft_model,spec_draft_ngl:n.spec_draft_ngl,spec_draft_n_max:n.spec_draft_n_max,spec_draft_n_min:n.spec_draft_n_min,spec_draft_p_min:n.spec_draft_p_min,spec_draft_threads:n.spec_draft_threads,spec_draft_threads_batch:n.spec_draft_threads_batch,spec_type:n.spec_type??l.draft?.spec_type,spec_ngram_simple_size_n:n.spec_ngram_simple_size_n,spec_ngram_simple_size_m:n.spec_ngram_simple_size_m,spec_ngram_simple_min_hits:n.spec_ngram_simple_min_hits,spec_ngram_mod_n_min:n.spec_ngram_mod_n_min,spec_ngram_mod_n_max:n.spec_ngram_mod_n_max,spec_ngram_mod_n_match:n.spec_ngram_mod_n_match,kv_overrides_keys:n.kv_overrides?Object.keys(n.kv_overrides):void 0,kv_overrides_vals:n.kv_overrides?Object.values(n.kv_overrides):void 0,reasoning_budget_tokens:n.reasoning_budget_tokens,reasoning_budget_message:n.reasoning_budget_message,reasoning_format:n.reasoning_format,skip_chat_parsing:n.skip_chat_parsing,prefill_assistant:n.prefill_assistant})).success&&!x.n_rpc_workers)throw new L(`Failed to load model`,`load_error`);if(!x.success&&!this.useMultiThread)throw new L(e.RPC_NEEDS_MULTI_THREAD,`load_error`)}catch(e){throw yield v(),e}if(!x.success){this.logger().debug(`The model does not fit in one wasm instance, using ${x.n_rpc_workers} rpc workers`);let e=this.exitCount;if(yield v(),this.exitCount!==e+1)throw new L(`exit() was called while the model was loading`,`load_error`);return yield this.loadModel(r,b(y({},n),{rpc_workers:x.n_rpc_workers}))}let S=b(y({},x),{metadata:{}});for(let e=0;e<x.metadata_key.length;e++)S.metadata[x.metadata_key[e]]=x.metadata_val[e];this.seed=n.seed,this.bosToken=S.token_bos,this.eosToken=S.token_eos,this.eotToken=S.token_eot,this.useEmbeddings=!!n.embeddings,this.useRerank=n.pooling_type==`rank`,this.metadata={hparams:{nVocab:S.n_vocab,nCtxTrain:S.n_ctx_train,nEmbd:S.n_embd,nLayer:S.n_layer},meta:S.metadata},this.hasEncoder=!!S.has_encoder,this.decoderStartToken=S.token_decoder_start,this.addBosToken=S.add_bos_token,this.addEosToken=S.add_eos_token,this.chatTemplate=S.metadata[`tokenizer.chat_template`],this.loadedContextInfo=S,this.eogTokens=new Set(S.list_tokens_eog),this.mediaMarker=S.media_marker,this.chatTemplateKwargs=n.default_template_kwargs??{},this.logger().debug({loadedCtxInfo:S})})}getLoadedContextInfo(){if(this.checkModelLoaded(),!this.loadedContextInfo)throw new L(`Loaded context info is not available`);return y({},this.loadedContextInfo)}createEmbedding(e){return C(this,null,function*(){if(this.checkModelLoaded(),!this.useEmbeddings)throw new L(`Embeddings is not enabled. Please set it via LoadModelParams.embeddings`);if(e.embd_normalize!==void 0&&(!Number.isInteger(e.embd_normalize)||e.embd_normalize<-1))throw new L(`embd_normalize must be an integer >= -1`,`inference_error`);let{input:t,files:n}=this.prepareEmbeddingInput(e.input),r=yield this.proxy.wllamaAction(`embedding`,{_name:`embd_req`,data_json:JSON.stringify(b(y({},e),{input:t})),files:n.map(e=>new Uint8Array(e))});if(!r.success)throw new L(r.message||`Model failed to start inference`,`inference_error`);return yield this.getResponse(e,!1,r.req_id)})}createRerank(e){return C(this,null,function*(){if(this.checkModelLoaded(),!this.useEmbeddings||!this.useRerank)throw new L(`Rerank is not enabled. Please set it via LoadModelParams: embeddings = true and pooling_type = rank`);let t=e.top_n??e.documents.length,n=0,r=[];for(let t=0;t<e.documents.length;t++){let i=yield this.proxy.wllamaAction(`rerank`,{_name:`rrnk_req`,data_json:JSON.stringify({query:e.query,document:e.documents[t]})});if(!i.success)throw new L(`Model failed to start reranking`,`inference_error`);let{score:a,tokens_evaluated:o}=yield this.getSingleResult(i.req_id,`reranking`);n+=o,r.push({index:t,score:a})}return r.sort((e,t)=>t.score-e.score),{model:this.getModelMetadata().meta[`general.name`]??``,object:`list`,usage:{prompt_tokens:n,total_tokens:n},results:r.slice(0,t).map(({index:e,score:t})=>({index:e,relevance_score:t}))}})}createSystemOne(e){return C(this,null,function*(){this.checkModelLoaded();let t=yield this.proxy.wllamaAction(`systemone`,{_name:`sys1_req`,data_json:JSON.stringify(e)});if(!t.success)throw new L(`Model failed to start systemone`,`inference_error`);return yield this.getSingleResult(t.req_id,`systemone`)})}createSpeech(e){return C(this,null,function*(){this.checkModelLoaded();let t=this.getSpeechChunks(e,this.proxy);if(e.stream)return t;try{for(var n=E(t),r,i,a;r=!(i=yield n.next()).done;r=!1){let e=i.value;if(e.final)return{audio:e.audio,sample_rate:e.sample_rate}}}catch(e){a=[e]}finally{try{r&&(i=n.return)&&(yield i.call(n))}finally{if(a)throw a[0]}}throw new L(`No speech result received`,`inference_error`)})}createTranscription(e){return C(this,null,function*(){if(this.checkModelLoaded(),!this.supportInputModality(`audio`))throw new L(`Audio input is not supported by the loaded model`,`inference_error`);if(e.stream&&e.onData)yield this.createCompletionImpl(e);else if(e.stream)return yield this.createCompletionGenerator(e);else return yield this.createCompletionImpl(b(y({},e),{stream:!1}))})}createRealtimeSession(){return C(this,arguments,function*(e={}){this.checkModelLoaded();let t=this.seed===void 0?{}:{seed:this.seed},n=yield this.proxy.wllamaAction(`realtime_start`,{_name:`rtst_req`,data_json:JSON.stringify(y(y({},t),e))});if(!n.success)throw new L(n.message||`Model failed to start realtime session`,`inference_error`);return new oo(this.proxy,n.req_id)})}createChatCompletion(e){return C(this,null,function*(){if(Object.keys(this.chatTemplateKwargs).length>0&&(e=b(y({},e),{chat_template_kwargs:y(y({},this.chatTemplateKwargs),e.chat_template_kwargs??{})})),e.stream&&e.onData)yield this.createCompletionImpl(e);else if(e.stream)return yield this.createCompletionGenerator(e);else return yield this.createCompletionImpl(b(y({},e),{stream:!1}))})}createCompletion(e){return C(this,null,function*(){if(e.stream&&e.onData)yield this.createCompletionImpl(e);else if(e.stream)return yield this.createCompletionGenerator(e);else return yield this.createCompletionImpl(b(y({},e),{stream:!1}))})}createCompletionImpl(e){return C(this,null,function*(){this.checkModelLoaded();let t=!!e.stream,n=!!e.messages,r=!!e.file,i={};this.seed!==void 0&&(i.seed=this.seed);let a=[];if(r){let t=e,{file:n}=t,r=x(t,[`file`]);a=[n];let i={};for(let e of[`stream`,`max_tokens`,`temperature`])r[e]!==void 0&&(i[e]=String(r[e]));e=y(y({},r),i)}if(n){let t=this.prepareMultimodalInput(e);e=t.params,a=t.files}let o=yield this.proxy.wllamaAction(`completion`,{_name:`cmpl_req`,is_chat:n,is_asr:r,data_json:JSON.stringify(y(y({},e),i)),files:a.map(e=>new Uint8Array(e))});if(!o.success)throw new L(`Model failed to start inference`,`inference_error`);return yield this.getResponse(e,t,o.req_id)})}createCompletionGenerator(e){return new Promise(t=>{t(ln(t=>{this.createCompletionImpl(b(y({},e),{onData:e=>t(e)})).then(()=>t(void 0,!0)).catch(e=>t(void 0,!1,e))})())})}supportInputModality(e){if(this.checkModelLoaded(),e===`image`)return!!this.loadedContextInfo.has_image_input;if(e===`audio`)return!!this.loadedContextInfo.has_audio_input;if(e===`video`)return!!this.loadedContextInfo.has_video_input;throw new L(`Unsupported modality: `+e,`unknown_error`)}saveSlotState(e=0){return C(this,null,function*(){this.checkModelLoaded();let t=yield this.proxy.wllamaAction(`slot_save`,{_name:`slsv_req`,id_slot:e});if(!t.success)throw new L(t.message||`Failed to save slot state`,`inference_error`);return t.data})}restoreSlotState(e,t=0){return C(this,null,function*(){this.checkModelLoaded();let n=yield this.proxy.wllamaAction(`slot_restore`,{_name:`slrs_req`,id_slot:t,data:e});if(!n.success)throw new L(n.message||`Failed to restore slot state`,`inference_error`);return n.n_tokens})}tokenize(e){return C(this,arguments,function*(e,t={}){this.checkModelLoaded();let n=yield this.proxy.wllamaAction(`tokenize`,{_name:`tokn_req`,data_json:JSON.stringify({content:e,add_special:t.addSpecial??!1,parse_special:t.parseSpecial??!0,with_pieces:t.withPieces??!1})});return JSON.parse(n.data_json).tokens})}detokenize(e){return C(this,null,function*(){this.checkModelLoaded();let t=yield this.proxy.wllamaAction(`detokenize`,{_name:`dtkn_req`,data_json:JSON.stringify({tokens:e})});return JSON.parse(t.data_json).content})}exit(){return C(this,null,function*(){this.exitCount++;let e=this.proxy,t=this.rpcWorkers;this.proxy=null,this.rpcWorkers=[],yield e?.wllamaExit();for(let e of t)yield e.wllamaExit()})}pickRpcWorkers(t,n){if(t.rpc_workers!==void 0){let r=t.rpc_workers;if(!Number.isInteger(r)||r<0||r>dn)throw new L(`rpc_workers must be an integer from 0 to ${dn}`,`load_error`);if(t.rpc_workers>0&&!this.useMultiThread)throw new L(`rpc_workers needs multi-thread, see the Cross-Origin headers in README`,`load_error`);if(t.rpc_workers>0&&!un(n.compat))throw new L(e.RPC_NEEDS_ASYNC_READ,`load_error`);return t.rpc_workers}return 0}autoRpcMemMax(t,n){let r=t.reduce((e,t)=>e+t.blob.size,0);if(!(r<er.autoMinSize)){if(un(n.compat))return this.useMultiThread?er.mainMemMax:er.singleThreadMemMax;if(r>=D.maxFileSize)throw new L(e.RPC_NEEDS_ASYNC_READ,`load_error`)}}startRpcWorkers(e,t,n){return C(this,null,function*(){if(e<=0)return;let r=this.useMultiThread?this.nbThreads:0,i=[];for(let a=0;a<e;a++){let e=5001+a,o=new SharedArrayBuffer(33554496),s=new ni(b(y({},t),{noWebGPU:!0}),r,this.config.suppressNativeLog??!1,this.logger());this.rpcWorkers.push(s),n.push(s),yield s.moduleInit([],{env:{},channels:[{port:e,sab:o,role:`server`}]}),yield s.rpcServe(e,Math.max(r,1)),i.push({port:e,sab:o,role:`client`})}return{env:{WLLAMA_RPC_SERVERS:i.map(e=>`127.0.0.1:${e.port}`).join(`,`)},channels:i}})}testBackendOps(){return C(this,arguments,function*(e=[]){if(!this.pathConfig.default)throw new L(`"default" is missing from pathConfig`,`load_error`);if(!(yield tn()))throw new L(`Multi-threading is required to run backend ops tests, but it is not supported in the current environment.`);let t=new ni(this.getWorkerResources(),0,this.config.suppressNativeLog??!1,this.logger());try{yield t.moduleInit([]);let n=yield t.wllamaStart();if(!n.success)throw new L(`Error while calling start function, result = ${n}`);let r=yield t.wllamaAction(`test_backend_ops`,{_name:`tbop_req`,args:[`test-backend-ops`,...e]});return{retcode:r.retcode,success:r.success}}finally{yield t.wllamaExit()}})}_getDebugInfo(){return C(this,null,function*(){return this.checkModelLoaded(),yield this.proxy.wllamaDebug()})}jsonDecode(e){try{return JSON.parse(e)}catch{throw this.logger().error(`Failed to parse JSON:`,e),new L(`Failed to parse model output`,`inference_error`)}}replaceMedia(e,t){return e.map(e=>{if(e.type===`text`)return e;if(!this.mediaMarker)throw new L(`Media marker is undefined`,`inference_error`);return t.push(e.data),{type:`text`,text:this.mediaMarker}})}prepareMultimodalInput(e){let t=e.messages,n=[],r=[];for(let e of t)Array.isArray(e.content)?n.push(b(y({},e),{content:this.replaceMedia(e.content,r)})):n.push(e);return{params:b(y({},e),{messages:n}),files:r}}prepareEmbeddingInput(e){let t=[],n=e=>typeof e==`object`&&!!e&&`type`in e&&(e.type===`text`||e.type===`image`),r=e=>Array.isArray(e)&&e.length>0&&e.every(n),i=e=>{if(e.some(e=>e.type===`text`&&typeof e.text!=`string`))throw new L(`Text input must contain a string in "text"`,`inference_error`);let n=this.replaceMedia(e,t).map(e=>e.text).join(``);if(n.length===0)throw new L(`Input content cannot be empty`,`inference_error`);return n},a=e;if(r(e)?a=i(e):Array.isArray(e)&&e.length>0&&e.every(r)&&(a=e.map(i)),t.length>0&&!this.supportInputModality(`image`))throw new L(`Image input is not supported by the loaded model`,`inference_error`);return{input:a,files:t}}cancelRequest(e){return C(this,null,function*(){try{yield this.proxy.wllamaAction(`cancel`,{_name:`cncl_req`,req_id:e})}catch(t){this.logger().warn(`Failed to cancel request`,e,t)}})}getSpeechChunks(e,t){return T(this,null,function*(){let n=e,{speaker_ref:r,abortSignal:i}=n,a=x(n,[`speaker_ref`,`abortSignal`]);if(i?.aborted)throw new R;if(this.proxy!==t)throw new L(`The model of this speech stream is not loaded anymore`,`inference_error`);let o=this.seed===void 0?{}:{seed:this.seed},s=yield new w(t.wllamaAction(`tts`,{_name:`tts__req`,data_json:JSON.stringify(y(y({},o),a)),files:r?[new Uint8Array(r)]:[]}));if(!s.success)throw new L(s.message||`Model failed to start speech generation`,`inference_error`);let c=s.req_id,l=()=>C(this,null,function*(){this.proxy===t&&(yield this.cancelRequest(c))}),u=()=>void l();i?.addEventListener(`abort`,u,{once:!0});let d=!1;try{for(;;){if(i?.aborted)throw new R;let e=yield new w(t.wllamaAction(`get_result`,{_name:`gres_req`,req_id:c}));if(i?.aborted)throw new R;if(d=!e.has_more,e.data_json){let t=this.jsonDecode(e.data_json);if(e.is_error)throw new L(t.message||`Unknown speech error`,`inference_error`);yield{audio:e.data_raw.slice().buffer,sample_rate:t.sample_rate,final:t.final}}if(d)return}}finally{i?.removeEventListener(`abort`,u),d||(yield new w(l()))}})}getSingleResult(e,t){return C(this,null,function*(){let n=!1;try{for(;;){let r=yield this.proxy.wllamaAction(`get_result`,{_name:`gres_req`,req_id:e}),i=r.data_json;if(i&&i.length>0){if(r.is_error)throw new L(this.jsonDecode(i).message||`Unknown ${t} error`,`inference_error`);return n=!0,this.jsonDecode(i)}if(!r.has_more){n=!0;break}}throw new L(`No ${t} result received`,`inference_error`)}finally{n||(yield this.cancelRequest(e))}})}getResponse(e,t,n){return C(this,null,function*(){var r;let i=null,a=!1;try{for(;;){if(e.abortSignal?.aborted)throw new R;let o=yield this.proxy.wllamaAction(`get_result`,{_name:`gres_req`,req_id:n}),s=o.data_json;if(!s||s.length===0){if(o.has_more)continue;a=!0;break}if(s==`null`)continue;let c=this.jsonDecode(s);if(i=c,o.is_error)throw this.logger().error(`Model returned an error:`,c),new L(c.message||`Unknown inference error`,`inference_error`);if(t){Array.isArray(c)||(c=[c]);for(let t of c)(r=e.onData)==null||r.call(e,t),i=t}if(!o.has_more){a=!0;break}}}finally{a||(yield this.cancelRequest(n))}return i})}checkWasmVersion(e){return C(this,null,function*(){let t=e=>e?.split(`-`).pop();if(t(e)===t(tr))return;let n=`wasm file version (${e??`unknown`}) does not match the expected version (${tr})`;if(this.config.skipVersionCheck)this.logger().warn(n);else throw yield this.exit(),new L(`${n}. Use the wasm file from the same release, or set skipVersionCheck to ignore this error`,`version_mismatch`)})}getWorkerResources(){let e={wasmPath:ot(this.pathConfig.default),compat:!1};return(an()?!rn():!M()||!rn())&&(this.compat?(this.compat.wasm===eo.wasm&&(this.logger().warn(`Compatibility mode is activated, using resources from CDN. To use local resources, please refer to @wllama/wllama-compat package.`),this.logger().warn(`IMPORTANT: Performance will be significantly degraded in compatibility mode.`)),e.wasmPath=ot(this.compat.wasm),e.jsPath=this.compat.worker,e.compat=!0):this.logger().warn(`Not using compat mode, the browser does not support JSPI or wasm relaxed SIMD: WebGPU and models over 4GB are disabled`)),an()&&!M()&&this.logger().warn(`This version of Firefox does not support JSPI, WebGPU and models over 4GB are disabled. Consider updating it, or enabling "javascript.options.wasm_js_promise_integration" in "about:config".`),e}};S(n,`RPC_NEEDS_ASYNC_READ`,`The model does not fit in one wasm instance (4GB): rpc workers need a browser with JSPI, or the compat build (see setCompat)`),S(n,`RPC_NEEDS_MULTI_THREAD`,`The model does not fit in one wasm instance (4GB): the single-thread build does not support more than that. Bigger models need multi-thread (see the Cross-Origin headers in README, and n_threads > 1)`);var co=n,lo=new URL(`wllama-PiaDxA9P.wasm`,import.meta.url).href,uo=Object.defineProperty,z=(e,t)=>uo(e,`name`,{value:t,configurable:!0}),es=(e=>typeof l<`u`?l:typeof Proxy<`u`?new Proxy(e,{get:(e,t)=>(typeof l<`u`?l:e)[t]}):e)(function(e){if(typeof l<`u`)return l.apply(this,arguments);throw Error(`Dynamic require of "`+e+`" is not supported`)}),r=(()=>{for(var e=/* @__PURE__ */ new Uint8Array(128),t=0;t<64;t++)e[t<26?t+65:t<52?t+71:t<62?t-4:t*4-205]=t;return t=>{for(var n=t.length,r=new Uint8Array((n-(t[n-1]==`=`)-(t[n-2]==`=`))*3/4|0),i=0,a=0;i<n;){var o=e[t.charCodeAt(i++)],s=e[t.charCodeAt(i++)],c=e[t.charCodeAt(i++)],l=e[t.charCodeAt(i++)];r[a++]=o<<2|s>>4,r[a++]=s<<4|c>>2,r[a++]=c<<6|l}return r}})();function ns(e){return!isNaN(parseFloat(e))&&isFinite(e)}function B(e){return e.charAt(0).toUpperCase()+e.substring(1)}function V(e){return function(){return this[e]}}z(ns,`_isNumber`),z(B,`_capitalize`),z(V,`_getter`);var H=[`isConstructor`,`isEval`,`isNative`,`isToplevel`],U=[`columnNumber`,`lineNumber`],W=[`fileName`,`functionName`,`source`],G=H.concat(U,W,[`args`],[`evalOrigin`]);function K(e){if(e)for(var t=0;t<G.length;t++)e[G[t]]!==void 0&&this[`set`+B(G[t])](e[G[t]])}for(z(K,`StackFrame`),K.prototype={getArgs:z(function(){return this.args},`getArgs`),setArgs:z(function(e){if(Object.prototype.toString.call(e)!==`[object Array]`)throw TypeError(`Args must be an Array`);this.args=e},`setArgs`),getEvalOrigin:z(function(){return this.evalOrigin},`getEvalOrigin`),setEvalOrigin:z(function(e){if(e instanceof K)this.evalOrigin=e;else if(e instanceof Object)this.evalOrigin=new K(e);else throw TypeError(`Eval Origin must be an Object or StackFrame`)},`setEvalOrigin`),toString:z(function(){var e=this.getFileName()||``,t=this.getLineNumber()||``,n=this.getColumnNumber()||``,r=this.getFunctionName()||``;return this.getIsEval()?e?`[eval] (`+e+`:`+t+`:`+n+`)`:`[eval]:`+t+`:`+n:r?r+` (`+e+`:`+t+`:`+n+`)`:e+`:`+t+`:`+n},`toString`)},K.fromString=z(function(e){var t=e.indexOf(`(`),n=e.lastIndexOf(`)`),r=e.substring(0,t),i=e.substring(t+1,n).split(`,`),a=e.substring(n+1);if(a.indexOf(`@`)===0)var o=/@(.+?)(?::(\d+))?(?::(\d+))?$/.exec(a,``),s=o[1],c=o[2],l=o[3];return new K({functionName:r,args:i||void 0,fileName:s,lineNumber:c||void 0,columnNumber:l||void 0})},`StackFrame$$fromString`),q=0;q<H.length;q++)K.prototype[`get`+B(H[q])]=V(H[q]),K.prototype[`set`+B(H[q])]=function(e){return function(t){this[e]=!!t}}(H[q]);var q;for(J=0;J<U.length;J++)K.prototype[`get`+B(U[J])]=V(U[J]),K.prototype[`set`+B(U[J])]=function(e){return function(t){if(!ns(t))throw TypeError(e+` must be a Number`);this[e]=Number(t)}}(U[J]);var J;for(Y=0;Y<W.length;Y++)K.prototype[`get`+B(W[Y])]=V(W[Y]),K.prototype[`set`+B(W[Y])]=function(e){return function(t){this[e]=String(t)}}(W[Y]);var Y,rs=K;function is(){var e=/^\s*at .*(\S+:\d+|\(native\))/m,t=/^(eval@)?(\[native code])?$/;return{parse:z(function(t){if(t.stack&&t.stack.match(e))return this.parseV8OrIE(t);if(t.stack)return this.parseFFOrSafari(t);throw Error(`Cannot parse given Error object`)},`ErrorStackParser$$parse`),extractLocation:z(function(e){if(e.indexOf(`:`)===-1)return[e];var t=/(.+?)(?::(\d+))?(?::(\d+))?$/.exec(e.replace(/[()]/g,``));return[t[1],t[2]||void 0,t[3]||void 0]},`ErrorStackParser$$extractLocation`),parseV8OrIE:z(function(t){return t.stack.split(`
`).filter(function(t){return!!t.match(e)},this).map(function(e){e.indexOf(`(eval `)>-1&&(e=e.replace(/eval code/g,`eval`).replace(/(\(eval at [^()]*)|(,.*$)/g,``));var t=e.replace(/^\s+/,``).replace(/\(eval code/g,`(`).replace(/^.*?\s+/,``),n=t.match(/ (\(.+\)$)/);t=n?t.replace(n[0],``):t;var r=this.extractLocation(n?n[1]:t);return new rs({functionName:n&&t||void 0,fileName:[`eval`,`<anonymous>`].indexOf(r[0])>-1?void 0:r[0],lineNumber:r[1],columnNumber:r[2],source:e})},this)},`ErrorStackParser$$parseV8OrIE`),parseFFOrSafari:z(function(e){return e.stack.split(`
`).filter(function(e){return!e.match(t)},this).map(function(e){if(e.indexOf(` > eval`)>-1&&(e=e.replace(/ line (\d+)(?: > eval line \d+)* > eval:\d+:\d+/g,`:$1`)),e.indexOf(`@`)===-1&&e.indexOf(`:`)===-1)return new rs({functionName:e});var t=/((.*".+"[^@]*)?[^@]*)(?:@)/,n=e.match(t),r=n&&n[1]?n[1]:void 0,i=this.extractLocation(e.replace(t,``));return new rs({functionName:r,fileName:i[0],lineNumber:i[1],columnNumber:i[2],source:e})},this)},`ErrorStackParser$$parseFFOrSafari`)}}z(is,`ErrorStackParser`);var as=new is;function os(){return typeof API<`u`&&API!==globalThis.API?API.runtimeEnv:ss({IN_BUN:typeof Bun<`u`,IN_DENO:typeof Deno<`u`,IN_NODE:typeof process==`object`&&typeof process.versions==`object`&&typeof process.versions.node==`string`&&!process.browser,IN_SAFARI:typeof navigator==`object`&&typeof navigator.userAgent==`string`&&navigator.userAgent.indexOf(`Chrome`)===-1&&navigator.userAgent.indexOf(`Safari`)>-1,IN_SHELL:typeof read==`function`&&typeof load==`function`,IN_WORKERD:typeof navigator==`object`&&navigator.userAgent?.includes(`Cloudflare-Workers`)})}z(os,`getGlobalRuntimeEnv`);var X=os();function ss(e){let t=e.IN_NODE&&typeof module<`u`&&module.exports&&typeof es==`function`&&typeof __dirname==`string`,n=e.IN_NODE&&!t,r=!e.IN_NODE&&!e.IN_DENO&&!e.IN_BUN,i=r&&typeof window<`u`&&typeof window.document<`u`&&typeof document.createElement==`function`&&`sessionStorage`in window&&typeof globalThis.importScripts!=`function`,a=r&&typeof globalThis.WorkerGlobalScope<`u`&&typeof globalThis.self<`u`&&globalThis.self instanceof globalThis.WorkerGlobalScope;if(a&&cs())throw Error(`Classic web workers are not supported`);let o={...e,IN_BROWSER:r,IN_BROWSER_MAIN_THREAD:i,IN_BROWSER_WEB_WORKER:a,IN_NODE_COMMONJS:t,IN_NODE_ESM:n};if(!(o.IN_BROWSER_MAIN_THREAD||o.IN_BROWSER_WEB_WORKER||o.IN_NODE||o.IN_SHELL||o.IN_WORKERD))throw Error(`Cannot determine runtime environment: ${JSON.stringify(o)}`);return o}function cs(){try{return globalThis.importScripts(`data:text/javascript,`),!0}catch{return!1}}z(ss,`calculateDerivedFlags`),z(cs,`isClassicWorker`);var ls,us,ds,ec;async function tc(){if(!X.IN_NODE||(ls=(await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1))).default,ds=await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1)),ec=await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1)),(await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1))).default,us=await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1)),ac=us.sep,typeof es<`u`))return;let e={fs:ds,crypto:await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1)),ws:await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1)),child_process:await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1))};globalThis.require=function(t){return e[t]}}function nc(e,t){return us.resolve(t||`.`,e)}function rc(e,t){return t===void 0&&(t=location),new URL(e,t).toString()}z(tc,`initNodeModules`),z(nc,`node_resolvePath`),z(rc,`browser_resolvePath`);var ic=X.IN_NODE?nc:X.IN_SHELL?z(e=>e,`resolvePath`):rc,ac;function oc(e,t){return e.startsWith(`file://`)&&(e=e.slice(7)),e.includes(`://`)?{response:fetch(e)}:{binary:ec.readFile(e).then(e=>new Uint8Array(e.buffer,e.byteOffset,e.byteLength))}}function sc(e,t){if(e.startsWith(`file://`)&&(e=e.slice(7)),e.includes(`://`))throw Error(`Shell cannot fetch urls`);return{binary:Promise.resolve(new Uint8Array(readbuffer(e)))}}function cc(e,t){let n=new URL(e,location);return{response:fetch(n,t?{integrity:t}:{})}}X.IN_NODE||(ac=`/`),z(oc,`node_getBinaryResponse`),z(sc,`shell_getBinaryResponse`),z(cc,`browser_getBinaryResponse`);var lc=X.IN_NODE?oc:X.IN_SHELL?sc:cc;async function uc(e,t){let{response:n,binary:r}=lc(e,t);if(r)return r;let i=await n;if(!i.ok)throw Error(`Failed to load '${e}': request failed.`);return new Uint8Array(await i.arrayBuffer())}z(uc,`loadBinaryFile`);var dc=X.IN_NODE?el:z(async e=>await import(e),`loadScript`);async function el(e){return e.startsWith(`file://`)&&(e=e.slice(7)),e.includes(`://`)?await import(e):await import(ls.pathToFileURL(e).href)}async function tl(e){if(X.IN_NODE){await tc();let t=await ec.readFile(e,{encoding:`utf8`});return JSON.parse(t)}if(X.IN_SHELL){let t=read(e);return JSON.parse(t)}return await(await fetch(e)).json()}async function nl(){if(X.IN_NODE_COMMONJS)return __dirname;let e;try{throw Error()}catch(t){e=t}let t=as.parse(e)[0].fileName;if(X.IN_NODE&&!t.startsWith(`file://`)&&(t=`file://${t}`),X.IN_NODE_ESM){let e=await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1));return(await import(`./__vite-browser-external-B1hEcR-P.js`).then(e=>/* @__PURE__ */ c(e.default,1))).fileURLToPath(e.dirname(t))}let n=t.lastIndexOf(ac);if(n===-1)throw Error(`Could not extract indexURL path from pyodide module location. Please pass the indexURL explicitly to loadPyodide.`);return t.slice(0,n)}function rl(e){return e.substring(0,e.lastIndexOf(`/`)+1)||globalThis.location?.toString()||`.`}function il(e){let t=e.FS,n=e.FS.filesystems.MEMFS,r=e.PATH,i={DIR_MODE:16895,FILE_MODE:33279,mount:z(function(e){if(!e.opts.fileSystemHandle)throw Error(`opts.fileSystemHandle is required`);return n.mount.apply(null,arguments)},`mount`),syncfs:z(async(e,t,n)=>{try{let r=i.getLocalSet(e),a=await i.getRemoteSet(e),o=t?a:r,s=t?r:a;await i.reconcile(e,o,s),n(null)}catch(e){n(e)}},`syncfs`),getLocalSet:z(e=>{let n=Object.create(null);function i(e){return e!==`.`&&e!==`..`}function a(e){return t=>r.join2(e,t)}z(i,`isRealDir`),z(a,`toAbsolute`);let o=t.readdir(e.mountpoint).filter(i).map(a(e.mountpoint));for(;o.length;){let e=o.pop(),r=t.stat(e);t.isDir(r.mode)&&o.push.apply(o,t.readdir(e).filter(i).map(a(e))),n[e]={timestamp:r.mtime,mode:r.mode}}return{type:`local`,entries:n}},`getLocalSet`),getRemoteSet:z(async e=>{let t=Object.create(null),n=await al(e.opts.fileSystemHandle);for(let[a,o]of n)a!==`.`&&(t[r.join2(e.mountpoint,a)]={timestamp:o.kind===`file`?new Date((await o.getFile()).lastModified):/* @__PURE__ */ new Date,mode:o.kind===`file`?i.FILE_MODE:i.DIR_MODE});return{type:`remote`,entries:t,handles:n}},`getRemoteSet`),loadLocalEntry:z(e=>{let r=t.lookupPath(e,{}).node,i=t.stat(e);if(t.isDir(i.mode))return{timestamp:i.mtime,mode:i.mode};if(t.isFile(i.mode))return r.contents=n.getFileDataAsTypedArray(r),{timestamp:i.mtime,mode:i.mode,contents:r.contents};throw Error(`node type not supported`)},`loadLocalEntry`),storeLocalEntry:z((e,n)=>{if(t.isDir(n.mode))t.mkdirTree(e,n.mode);else if(t.isFile(n.mode))t.writeFile(e,n.contents,{canOwn:!0});else throw Error(`node type not supported`);t.chmod(e,n.mode),t.utime(e,n.timestamp,n.timestamp)},`storeLocalEntry`),removeLocalEntry:z(e=>{var n=t.stat(e);t.isDir(n.mode)?t.rmdir(e):t.isFile(n.mode)&&t.unlink(e)},`removeLocalEntry`),loadRemoteEntry:z(async e=>{if(e.kind===`file`){let t=await e.getFile();return{contents:new Uint8Array(await t.arrayBuffer()),mode:i.FILE_MODE,timestamp:new Date(t.lastModified)}}if(e.kind===`directory`)return{mode:i.DIR_MODE,timestamp:/* @__PURE__ */ new Date};throw Error(`unknown kind: `+e.kind)},`loadRemoteEntry`),storeRemoteEntry:z(async(e,n,i)=>{let a=e.get(r.dirname(n)),o=t.isFile(i.mode)?await a.getFileHandle(r.basename(n),{create:!0}):await a.getDirectoryHandle(r.basename(n),{create:!0});if(o.kind===`file`){let e=await o.createWritable();await e.write(i.contents),await e.close()}e.set(n,o)},`storeRemoteEntry`),removeRemoteEntry:z(async(e,t)=>{await e.get(r.dirname(t)).removeEntry(r.basename(t)),e.delete(t)},`removeRemoteEntry`),reconcile:z(async(e,n,a)=>{let o=0,s=[];Object.keys(n.entries).forEach(function(e){let r=n.entries[e],i=a.entries[e];(!i||t.isFile(r.mode)&&r.timestamp.getTime()>i.timestamp.getTime())&&(s.push(e),o++)}),s.sort();let c=[];if(Object.keys(a.entries).forEach(function(e){n.entries[e]||(c.push(e),o++)}),c.sort().reverse(),!o)return;let l=n.type===`remote`?n.handles:a.handles;for(let t of s){let n=r.normalize(t.replace(e.mountpoint,`/`)).substring(1);if(a.type===`local`){let e=l.get(n),r=await i.loadRemoteEntry(e);i.storeLocalEntry(t,r)}else{let e=i.loadLocalEntry(t);await i.storeRemoteEntry(l,n,e)}}for(let t of c)if(a.type===`local`)i.removeLocalEntry(t);else{let n=r.normalize(t.replace(e.mountpoint,`/`)).substring(1);await i.removeRemoteEntry(l,n)}},`reconcile`)};e.FS.filesystems.NATIVEFS_ASYNC=i}z(el,`nodeLoadScript`),z(tl,`loadLockFile`),z(nl,`calculateDirname`),z(rl,`calculateInstallBaseUrl`),z(il,`initializeNativeFS`);var al=z(async e=>{let t=[];async function n(e){for await(let r of e.values())t.push(r),r.kind===`directory`&&await n(r)}z(n,`collect`),await n(e);let r=/* @__PURE__ */ new Map;r.set(`.`,e);for(let n of t){let t=(await e.resolve(n)).join(`/`);r.set(t,n)}return r},`getFsHandles`),ol=r(`AGFzbQEAAAABDANfAGAAAW9gAW8BfwMDAgECBygCE0pzdl9HZXRFcnJvcl9pbXBvcnQAAA5Kc3ZFcnJvcl9DaGVjawABChMCBwD7AQD7GwsJACAA+xr7FAAL`),sl=async function(){try{let e=await WebAssembly.compile(ol);return await WebAssembly.instantiate(e)}catch(e){if(e instanceof WebAssembly.CompileError)return;throw e}}();async function cl(){let e=await sl;if(e)return e.exports;let t=Symbol(`error marker`);return{Jsv_GetError_import:z(()=>t,`Jsv_GetError_import`),JsvError_Check:z(e=>e===t,`JsvError_Check`)}}function ll(e){let t={config:e,runtimeEnv:X},n={noImageDecoding:!0,noAudioDecoding:!0,noWasmDecoding:!1,preRun:ru(e),print:e.stdout,printErr:e.stderr,onExit(e){n.exitCode=e},thisProgram:e._sysExecutable,arguments:e.args,API:t,locateFile:z(t=>e.indexURL+t,`locateFile`),instantiateWasm:iu(e.indexURL)};return n}function ul(e){return function(t){try{t.FS.mkdirTree(e)}catch(t){console.error(`Error occurred while making a home directory '${e}':`),console.error(t),console.error(`Using '/' for a home directory instead`),e=`/`}t.FS.chdir(e)}}function dl(e){return function(t){Object.assign(t.ENV,e)}}function eu(e){return e?[async t=>{t.addRunDependency(`fsInitHook`);try{await e(t.FS,{sitePackages:t.API.sitePackages})}finally{t.removeRunDependency(`fsInitHook`)}}]:[]}function tu(e){let t=e.HEAPU32[e._Py_Version>>>2];return[t>>>24&255,t>>>16&255,t>>>8&255]}function nu(e){let t=uc(e);return async e=>{e.API.pyVersionTuple=tu(e);let[n,r]=e.API.pyVersionTuple;e.FS.mkdirTree(`/lib`),e.API.sitePackages=`/lib/python${n}.${r}/site-packages`,e.FS.mkdirTree(e.API.sitePackages),e.FS.mkdirTree(`/lib/python${n}.${r}/lib-dynload`),e.addRunDependency(`install-stdlib`);try{let i=await t;e.FS.writeFile(`/lib/python${n}${r}.zip`,i)}catch(e){console.error(`Error occurred while installing the standard library:`),console.error(e)}finally{e.removeRunDependency(`install-stdlib`)}}}function ru(e){let t;return t=e.stdLibURL==null?e.indexURL+`python_stdlib.zip`:e.stdLibURL,[nu(t),ul(e.env.HOME),dl(e.env),il,...eu(e.fsInit)]}function iu(e){if(typeof WasmOffsetConverter<`u`)return;let{binary:t,response:n}=lc(e+`pyodide.asm.wasm`),r=cl();return function(e,i){return async function(){let{Jsv_GetError_import:a,JsvError_Check:o}=await r;e.env.Jsv_GetError_import=a,e.env.JsvError_Check=o;try{let r;r=n?await WebAssembly.instantiateStreaming(n,e):await WebAssembly.instantiate(await t,e);let{instance:a,module:o}=r;i(a,o)}catch(e){console.warn(`wasm instantiation failed!`),console.warn(e)}}(),{}}}function Z(e){return e===void 0||e.endsWith(`/`)?e:e+`/`}async function au(e={}){if(await tc(),e.lockFileContents&&e.lockFileURL)throw Error(`Can't pass both lockFileContents and lockFileURL`);let t=e.indexURL||await nl();if(t=Z(ic(t)),e.packageBaseUrl=Z(e.packageBaseUrl),e.cdnUrl=Z(e.packageBaseUrl??`https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`),!e.lockFileContents){let n=e.lockFileURL??t+`pyodide-lock.json`;e.lockFileContents=tl(n),e.packageBaseUrl??=rl(n)}e.indexURL=t,e.packageCacheDir&&=Z(ic(e.packageCacheDir));let n={jsglobals:globalThis,stdin:globalThis.prompt?()=>globalThis.prompt():void 0,args:[],env:{},packages:[],packageCacheDir:e.packageBaseUrl,enableRunUntilComplete:!0,checkAPIVersion:!0,BUILD_ID:`1e170351f97e56f0814b6a94f77bf4f6ec7d8835c8b8b26c6b5282c473979fc3`},r=Object.assign(n,e);return r.env.HOME??=`/home/pyodide`,r.env.PYTHONINSPECT??=`1`,r}function ou(e){let t=ll(e),n=t.API;return n.lockFilePromise=Promise.resolve(e.lockFileContents),t}async function su(e){return e.createPyodideModule?e.createPyodideModule:(await dc(`${e.indexURL}pyodide.asm.mjs`)).default}async function cu(e,t){if(!e._loadSnapshot)return;let n=await e._loadSnapshot,r=ArrayBuffer.isView(n)?n:new Uint8Array(n);return t.noInitialRun=!0,t.INITIAL_MEMORY=r.length,r}async function lu(e,t){let n=await e(t);if(t.exitCode!==void 0)throw new n.ExitStatus(t.exitCode);return n}function uu(e,t){let n=e.API;if(t.pyproxyToStringRepr&&n.setPyProxyToStringMethod(!0),t.convertNullToNone&&n.setCompatNullToNone(!0),t.toJsLiteralMap&&n.setCompatToJsLiteralMap(!0),n.version!==`314.0.8`&&t.checkAPIVersion)throw Error(`Pyodide version does not match: '314.0.8' <==> '${n.version}'. If you updated the Pyodide version, make sure you also updated the 'indexURL' parameter passed to loadPyodide.`);e.locateFile=e=>{throw e.endsWith(`.so`)?/* @__PURE__ */ Error(`Failed to find dynamic library "${e}"`):/* @__PURE__ */ Error(`Unexpected call to locateFile("${e}")`)}}function du(e,t,n){let r=e.API,i;return t&&(i=r.restoreSnapshot(t)),r.finalizeBootstrap(i,n._snapshotDeserializer)}async function ed(e,t){let n=e._api;return n.sys.path.insert(0,``),n._pyodide.set_excepthook(),await n.packageIndexReady,n.initializeStreams(t.stdin,t.stdout,t.stderr),e}async function td(e={}){let t=await au(e),n=ou(t),r=await su(t),i=await cu(t,n),a=await lu(r,n);return uu(a,t),await ed(du(a,i,t),t)}z(cl,`getJsvErrorImport`),z(ll,`createSettings`),z(ul,`createHomeDirectory`),z(dl,`setEnvironment`),z(eu,`callFsInitHook`),z(tu,`computeVersionTuple`),z(nu,`installStdlib`),z(ru,`getFileSystemInitializationFuncs`),z(iu,`getInstantiateWasmFunc`),z(Z,`withTrailingSlash`),z(au,`initializeConfiguration`),z(ou,`createEmscriptenSettings`),z(su,`loadWasmScript`),z(cu,`prepareSnapshot`),z(lu,`instantiatePyodideModule`),z(uu,`configureAPI`),z(du,`bootstrapPyodide`),z(ed,`finalizeSetup`),z(td,`loadPyodide`);const nd=async e=>(await e).arrayBuffer();WebAssembly.compileStreaming=async e=>WebAssembly.compile(await nd(e)),WebAssembly.instantiateStreaming=async(e,t)=>WebAssembly.instantiate(await nd(e),t);let Q=null,rd=null,id=null,ad=1,od=!1,sd=null,$=null;const cd={...t,log(){},info(){},warn(){},error:(...e)=>console.warn(...e)},ld=!!WebAssembly.Suspending;async function ud(){let e=await navigator.gpu?.requestAdapter().catch(()=>null);if(!e)return!1;let{isFallbackAdapter:t,description:n,vendor:r,architecture:i}=e.info??{};return!t&&!/basic render|warp|swiftshader|llvmpipe|software/i.test(`${n} ${r} ${i}`)}async function dd(e,t){let n=function(e){if(!ld)return new Blob([e]);let t=e;return{size:e.byteLength,slice:(e,n)=>({arrayBuffer:async()=>t.slice(e,n)}),letGo(){t=null}}}(e),r=async e=>{let r=new co({default:new URL(lo,self.location.href).href},{logger:cd,suppressNativeLog:!0});try{return await r.loadModel([n],{...t,...e}),r}catch(e){throw await r.exit().catch(()=>{}),e}},i={n_gpu_layers:0},a=t.n_gpu_layers===0||!await ud()?await r(i):await r({}).catch(e=>(console.warn(`The teacher is using the processor, because the graphics card did not work.`,e),r(i)));return n.letGo?.(),a}async function ef(e){let t=[];for(let n of e.toJs?.()??e){let e=await id.tokenize(n),r=e.length>500?await id.detokenize(e.slice(0,480)):n,{data:[{embedding:i}]}=await id.createEmbedding({input:r}),a=Math.hypot(...i)||1;t.push(i.map(e=>e/a))}return t}const tf=e=>{let t=e.split(/(?<=[.!?])\s+/).map(e=>e.trim()).filter(e=>e.length>12);return t.indexOf(t.at(-1))<t.length-1};let nf=[];async function*rf(e,t){$=new AbortController;let n=await rd.createChatCompletion({messages:[{role:`system`,content:e},...nf,{role:`user`,content:t}],max_tokens:220,temperature:0,stream:!0,abortSignal:$.signal,chat_template_kwargs:{enable_thinking:!1}}),r=``;for await(let e of n){let t=e.choices?.[0]?.delta?.content;if(t){if(r+=t,/[.!?]\s*$/.test(r)&&tf(r)){$.abort();return}yield t}}}let af=null,of=!1;async function sf(){for(;;){let e=of||od?0:await lf(()=>Q.learn(ad,4)).catch(e=>(console.warn(`Part of the book could not be learned.`,e),0));self.postMessage({left:e}),e||await new Promise(e=>{sd=e})}}let cf=Promise.resolve();function lf(e){let t=cf.then(e);return cf=t.catch(()=>{}),t}const uf={start:async function({models:e,files:t}){let n=navigator.hardwareConcurrency||2,r=td({indexURL:t,packageBaseUrl:t}).then(async e=>{let n=await fetch(`${t}python.zip`,{cache:`no-store`});if(!n.ok)throw Error(`The teacher is missing from this copy of the app`);return e.unpackArchive(await n.arrayBuffer(),`zip`,{extractDir:`/lib/python3.14/site-packages`}),e}),i=Promise.all([dd(e.meanings,{embeddings:!0,pooling_type:`LLAMA_POOLING_TYPE_CLS`,n_ctx:512,n_batch:512,n_ubatch:512,n_gpu_layers:0,n_threads:Math.max(1,Math.floor(n/2))}),dd(e.answers,{n_ctx:4096,n_threads:Math.max(1,Math.min(8,n-1))})]),[a]=await Promise.all([r,i]);[id,rd]=await i;let o=a.toPy({});await a.runPythonAsync(`"""A teacher for one book, built on DocIntel.

DocIntel does the reading, cutting up, indexing, searching and citing, with its
own code unchanged. The classes here are the pieces it asks its host to supply:
where pages come from, where vectors are kept, and which models to use. Here
they are the open book, plain memory, and two small models in the browser.
"""

import re

import numpy as np
import structlog
from docintel.citations.builder import DefaultCitationBuilder
from docintel.core.models import EmbeddedChunk, GenerationChunk, KnowledgeBase, RawDocument, SearchResult, SourceType
from docintel.indexing.indexer import IncrementalIndexer
from docintel.ingestion.chunking.recursive_chunker import RecursiveChunker
from docintel.ingestion.pipeline import IngestionPipeline
from docintel.retrieval._tokenize import tokenize
from docintel.retrieval.hybrid_retriever import HybridRetriever
from docintel.retrieval.sparse_retriever import BM25SparseRetriever

structlog.configure(wrapper_class=structlog.make_filtering_bound_logger(40))

COMMON = set(tokenize(
    "a about an and are as at be book by can could did do does explain for from give had has have he her him his how i "
    "in into is it its many me mean means more much my of on one or page say says she should so tell than that the their "
    "them then there they this to us was we were what when where which who whom why will with would you your"
))


def page_of(chunk):
    return int(chunk.metadata.source_uri.removeprefix("page:"))


def worth_quoting(text):
    """Leaves out scraps, contents pages and indexes, which match many words
    but explain nothing."""
    words = text.split()
    numbers = sum(1 for word in words if re.fullmatch(r"[\\d.,–-]*\\d[\\d.,–-]*", word))
    return len(words) >= 25 and numbers < len(words) * 0.15 and not re.match(r"(?:table of )?contents\\b", text, re.IGNORECASE)


class BookPages:
    """Loader: hands DocIntel the pages that the reader has open."""

    supported_extensions = ()

    def __init__(self):
        self.waiting = []

    def can_load(self, source):
        return source == "book"

    async def load(self, source, knowledge_base_id):
        pages, self.waiting = self.waiting, []
        return [
            RawDocument(content=text, source_uri=f"page:{number}", source_type=SourceType.TXT, knowledge_base_id=knowledge_base_id)
            for number, text in pages
        ]


class SeenPages:
    """HashRegistry in memory."""

    def __init__(self):
        self.hashes = {}

    async def get_hash(self, knowledge_base_id, source_uri):
        return self.hashes.get((knowledge_base_id, source_uri))

    async def set_hash(self, knowledge_base_id, source_uri, content_hash):
        self.hashes[knowledge_base_id, source_uri] = content_hash

    async def has_changed(self, knowledge_base_id, source_uri, current_hash):
        return await self.get_hash(knowledge_base_id, source_uri) != current_hash


class BookStore:
    """VectorStore in memory. A chunk can be found by its words at once, and by
    its meaning as soon as its vector has been worked out."""

    def __init__(self):
        self.chunks = {}
        self.vectors = {}

    async def ensure_collection(self, collection, dimensions):
        pass

    async def drop_collection(self, collection):
        self.chunks.clear()
        self.vectors.clear()

    async def upsert(self, collection, embedded_chunks):
        for item in embedded_chunks:
            self.chunks[item.chunk.id] = item.chunk
            if item.vector:
                self.vectors[item.chunk.id] = np.array(item.vector, dtype=np.float32)

    async def delete_by_document_id(self, collection, document_id):
        self.drop(lambda chunk: chunk.document_id == document_id)

    async def delete_by_source_uri(self, collection, source_uri):
        return self.drop(lambda chunk: chunk.metadata.source_uri == source_uri)

    def drop(self, unwanted):
        gone = [key for key, chunk in self.chunks.items() if unwanted(chunk)]
        for key in gone:
            del self.chunks[key]
            self.vectors.pop(key, None)
        return len(gone)

    async def search(self, collection, query_vector, top_k, filters=None):
        if not self.vectors or not query_vector:
            return []
        keys = list(self.vectors)
        scores = np.stack([self.vectors[key] for key in keys]) @ np.array(query_vector, dtype=np.float32)
        best = np.argsort(-scores)[:top_k]
        return [SearchResult(chunk=self.chunks[keys[i]], score=float(scores[i])) for i in best]

    async def get_existing_content_hashes(self, collection):
        return {chunk.metadata.content_hash for chunk in self.chunks.values()}

    async def get_all_chunks(self, collection):
        return list(self.chunks.values())


class KeyWords:
    """SparseRetriever: DocIntel's, asked only for the words that matter. In a
    single book "what" and "does" are rarer than you would think."""

    def __init__(self, store):
        self.bm25 = BM25SparseRetriever(store)
        self.invalidate = self.bm25.invalidate

    async def search(self, collection, query, top_k):
        words = [word for word in tokenize(query) if word not in COMMON]
        return await self.bm25.search(collection, " ".join(words) or query, top_k)


class SmallEmbedder:
    """Embedder: BGE small, in the browser. Chunks are stored without a vector
    first, so a long book can be asked about straight away."""

    model_id = "bge-small-en-v1.5"
    dimensions = 384

    def __init__(self, embed):
        self.embed = embed

    async def embed_chunks(self, chunks):
        return [EmbeddedChunk(chunk=chunk, vector=[], model_id=self.model_id) for chunk in chunks]

    async def embed_query(self, query):
        vectors = await self.embed([f"Represent this sentence for searching relevant passages: {query}"])
        return list(vectors.to_py()[0])


class SmallModel:
    """LLM: Qwen3.5 0.8B, in the browser."""

    model_id = "qwen3.5-0.8b"

    def __init__(self, generate):
        self.generate = generate
        self.citations = DefaultCitationBuilder()

    async def stream_generate(self, query, context, system_prompt=None):
        passages = "\\n\\n".join(f"[Page {page_of(r.chunk)}]\\n{r.chunk.content[:1600]}" for r in context)
        async for text in self.generate(system_prompt, f"{passages}\\n\\n{query}"):
            yield GenerationChunk(text=text)
        yield GenerationChunk(text="", citations=self.citations.build(context), is_final=True)


class Teacher:
    def __init__(self, embed, generate):
        self.embedder = SmallEmbedder(embed)
        self.model = SmallModel(generate)
        self.open()

    def open(self):
        self.book = KnowledgeBase(
            name="Open book", embedding_model_id=self.embedder.model_id, embedding_dimensions=self.embedder.dimensions
        )
        self.pages = BookPages()
        self.store = BookStore()
        self.words = KeyWords(self.store)
        self.indexer = IncrementalIndexer(
            self.pages,
            IngestionPipeline(chunker=RecursiveChunker(chunk_size_tokens=200, overlap_tokens=25)),
            self.embedder,
            self.store,
            SeenPages(),
        )
        self.indexer.add_invalidate_callback(self.words.invalidate)

    async def add(self, pages):
        self.pages.waiting = list(pages.to_py())
        result = await self.indexer.index_source("book", self.book.id)
        if result.error:
            raise RuntimeError(result.error)

    async def learn(self, page, count):
        """Works out the meaning of the next few chunks, nearest to \`page\` first."""
        store = self.store
        left = [chunk for key, chunk in store.chunks.items() if key not in store.vectors]
        left.sort(key=lambda chunk: abs(page_of(chunk) - page))
        batch = left[:count]
        if batch:
            vectors = (await self.embedder.embed([chunk.content for chunk in batch])).to_py()
            await store.upsert(self.book.id, [
                EmbeddedChunk(chunk=chunk, vector=list(vector), model_id=self.embedder.model_id)
                for chunk, vector in zip(batch, vectors) if chunk.id in store.chunks
            ])
        return len(left) - len(batch)

    async def find(self, question, count):
        """The passages for a question, and whether they look like an answer to it."""
        # Meaning counts for as much of the book as has been worked out so far.
        # Otherwise the pages done first would win whatever they say.
        known = len(self.store.vectors) / max(1, len(self.store.chunks))
        retriever = HybridRetriever(self.embedder, self.store, self.words, alpha=0.6 * known)
        results = await retriever.retrieve(self.book.id, question, count * 5)
        found = [result for result in results if worth_quoting(result.chunk.content)][:count]
        words = set(tokenize(question)) - COMMON
        texts = [set(tokenize(result.chunk.content)) for result in found]
        shared = max((len(words & text) / len(words) for text in texts), default=0) if words else 0
        vector = await self.embedder.embed_query(question)
        near = await self.store.search(self.book.id, vector, 1)
        return found, shared, near[0].score if near else None

    async def answer(self, question, search, style, page, page_only, count, tell):
        if page_only:
            here = [chunk for chunk in self.store.chunks.values() if page_of(chunk) == page]
            wanted = set(tokenize(search))
            here.sort(key=lambda chunk: (-len(wanted & set(tokenize(chunk.content))), chunk.chunk_index))
            found = [SearchResult(chunk=chunk, score=1) for chunk in here[:count]]
        else:
            found, shared, near = await self.find(search, count)
            # Weak matches are turned away here, because a small model given the
            # wrong pages would rather make something up than say so.
            if shared < 0.34 and (near is None or near < 0.72):
                found = []
        tell("strength", [0, 0] if page_only else [shared, near or 0])
        tell("passages", [[page_of(result.chunk), result.chunk.content] for result in found])
        if not found:
            return
        async for piece in self.model.stream_generate(question, found, style):
            if piece.text:
                tell("text", piece.text)


def make_teacher(embed, generate, tell):
    from pyodide.ffi import to_js

    teacher = Teacher(embed, generate)
    plain = teacher.answer

    async def answer(*request):
        await plain(*request, lambda kind, value: tell(kind, to_js(value)))

    teacher.answer = answer
    return teacher
`,{globals:o});let s=null;af=e=>{s=e},Q=o.get(`make_teacher`)(ef,rf,(e,t)=>self.postMessage({id:s,[e]:t})),sf()},open:()=>lf(()=>Q.open()),async add({pages:e}){await lf(()=>Q.add(e)),sd?.()},async ask({question:e,search:t,style:n,page:r,pageOnly:i,count:a,before:o},s){of=!0;try{nf=o,await lf(()=>(af(s),Q.answer(e,t,n,r,i,a)))}finally{of=!1,sd?.()}}};self.onmessage=async({data:e})=>{if(e.job===`stop`)$?.abort();else if(e.job===`rest`)({resting:od}=e),sd?.();else if(e.job===`place`)ad=e.page;else try{await uf[e.job](e,e.id),self.postMessage({id:e.id,done:!0})}catch(t){self.postMessage({id:e.id,error:String(t?.message??t),stopped:!!$?.signal.aborted})}};export{e as t};