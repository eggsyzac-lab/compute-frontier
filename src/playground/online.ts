export type Connection = {url:string; key:string; model:string}

export function chatURL(value:string) {
  try {
    const url=new URL(value.trim())
    if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash) return null
    const path=url.pathname.replace(/\/+$/,'')
    url.pathname=path.endsWith('/chat/completions')?path:(path||'/v1')+'/chat/completions'
    return url
  } catch { return null }
}

// Only the explicitly confirmed current prompt is sent. No session history,
// document, save, founder identity, local test outputs or telemetry is included.
export async function requestText(connection:Connection,prompt:string,signal:AbortSignal) {
  const url=chatURL(connection.url)
  if(!url || !connection.model.trim())throw new Error('Enter an HTTPS endpoint and model ID.')
  const headers:Record<string,string>={'Content-Type':'application/json'}
  if(connection.key.trim())headers.Authorization='Bearer '+connection.key.trim()
  let response:Response
  try {
    response=await fetch(url,{
      method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',
      referrerPolicy:'no-referrer',signal,headers,
      body:JSON.stringify({model:connection.model.trim(),messages:[{role:'user',content:prompt}],max_tokens:512,stream:false}),
    })
  } catch {
    throw new Error(signal.aborted?'Request stopped or timed out.':'Couldn’t reach the provider. Check your connection, CORS policy and endpoint URL.')
  }
  if(!response.ok)throw new Error('Provider returned HTTP '+response.status+'. Check the model ID, access key and quota.')
  const limit=1024*1024
  const stream=response.body?.getReader()
  if(!stream)throw new Error('The provider did not return a chat completion.')
  const decoder=new TextDecoder()
  let bytes=0,body=''
  while(true){
    const result=await stream.read().catch(()=>null)
    if(!result)throw new Error('The response was interrupted.')
    if(result.done)break
    bytes+=result.value.byteLength
    if(bytes>limit){
      void stream.cancel().catch(()=>{})
      throw new Error('Provider response was too large.')
    }
    body+=decoder.decode(result.value,{stream:true})
  }
  let json
  try {json=JSON.parse(body+decoder.decode())}
  catch {throw new Error('The provider did not return a chat completion.')}
  const text=json?.choices?.[0]?.message?.content
  if(typeof text!=='string'||!text.trim())throw new Error('The provider did not return a chat completion.')
  return text.slice(0,8192)
}
