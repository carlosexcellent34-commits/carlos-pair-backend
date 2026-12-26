const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const pino = require('pino')
const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys')
const app = express()
app.use(cors())
app.use(express.json())
app.get('/', (req,res)=>res.json({status:'CARLOS PAIR BACKEND ONLINE ✅'}))
app.post('/api/pair', async (req,res)=>{
  let number = String(req.body.number||'').replace(/[^0-9]/g,'')
  if(!number) return res.json({success:false, error:'Number required'})
  if(!number.startsWith('234') && number.length===10) number='234'+number.slice(1)
  try{
    const dir = path.join(__dirname, 'sessions', number)
    if(!fs.existsSync(dir)) fs.mkdirSync(dir,{recursive:true})
    const { state, saveCreds } = await useMultiFileAuthState(dir)
    const { version } = await fetchLatestBaileysVersion()
    const sock = makeWASocket({version, auth:state, logger:pino({level:'silent'}), printQRInTerminal:false, browser:['CARLOS-XMD','Chrome','1.0']})
    sock.ev.on('creds.update', saveCreds)
    await new Promise(r=>setTimeout(r,2000))
    if(sock.authState.creds.registered) return res.json({success:true, message:'Already paired!'})
    const code = await sock.requestPairingCode(number)
    const formatted = code?.match(/.{1,4}/g)?.join('-') || code
    setTimeout(()=>{try{sock.end()}catch{}}, 120000)
    return res.json({success:true, code:formatted, number})
  }catch(e){ return res.json({success:false, error:e.message}) }
})
app.get('/api/stats', (req,res)=>{
  let total=0
  const sDir=path.join(__dirname,'sessions')
  if(fs.existsSync(sDir)) total=fs.readdirSync(sDir).length
  res.json({success:true, totalPaired:total, usersOnline:total, commands:100, daysLive:1})
})
const PORT = process.env.PORT || 3000
app.listen(PORT, ()=>console.log('RUNNING ON '+PORT))
