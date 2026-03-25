import { useState, useRef, useEffect } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────
const ANON_NAMES = ["GhostFox","ShadowOwl","CipherWolf","NullByte","VoidHawk","CryptoMoth",
  "PhantomEel","StealthBat","MirrorRat","EchoShark","QuantumDust","IronVeil","SilentArc","DarkPulse"];
const ANON_COLORS = ["#00ffb2","#ff6b6b","#845ef7","#ffd43b","#74c0fc","#f783ac","#69db7c","#ff922b"];
const COMMUNITIES  = ["all","privacy","opsec","photos","videos","offgrid","tech","news","random","meta"];
const MOD_KEY      = "ghost2024";
const PUZZLES      = [
  {q:"8 + 5 = ?",a:"13"},{q:"Sides on a hexagon?",a:"6"},
  {q:"After Tuesday comes?",a:"wednesday"},{q:"3 × 7 = ?",a:"21"}];

const rand = a => a[Math.floor(Math.random()*a.length)];
const uid  = ()  => Math.random().toString(36).slice(2,9);
const ago  = ts  => { const s=Math.floor((Date.now()-ts)/1000);
  if(s<60)return`${s}s`; if(s<3600)return`${Math.floor(s/60)}m`;
  if(s<86400)return`${Math.floor(s/3600)}h`; return`${Math.floor(s/86400)}d`; };

// ─── Bot identities ───────────────────────────────────────────────────────────
const COMEDY_BOT = {
  name: "GiggleGhost",
  color: "#ffd43b",
  emoji: "😄",
  badge: "ComedyBot",
  badgeColor: "#ffd43b",
  badgeBg: "rgba(255,212,59,.12)",
};
const FACTCHECK_BOT = {
  name: "TruthSpecter",
  color: "#74c0fc",
  emoji: "🔬",
  badge: "FactCheckBot",
  badgeColor: "#74c0fc",
  badgeBg: "rgba(116,192,252,.12)",
};

// ─── Claude API call ──────────────────────────────────────────────────────────
async function callClaude(systemPrompt, userMessage) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    }),
  });
  const data = await response.json();
  return data.content?.[0]?.text || "";
}

// ─── Seed posts ───────────────────────────────────────────────────────────────
const SEED = [
  { id:"p1", type:"text", status:"approved", pinned:true, isBot:false,
    title:"Welcome to AnonBoard — read before posting",
    body:"No face scans. No iris data. No phone numbers. Just anonymous community.",
    author:"GhostFox", ac:"#00ffb2", community:"meta", votes:2341, reports:0, awards:[],
    comments:[], ts:Date.now()-172800000 },
  { id:"p2", type:"text", status:"approved", pinned:false, isBot:false,
    title:"Privacy is a right, not a feature",
    body:"Tired of apps demanding your face, fingerprint, or iris just to post a comment. We deserve anonymous spaces online.",
    author:"CipherWolf", ac:"#ff6b6b", community:"privacy", votes:847, reports:0, awards:[],
    comments:[
      {id:"c1",author:"VoidHawk",ac:"#845ef7",body:"100%. Biometrics are permanent — you can't change your iris.",votes:312,ts:Date.now()-3600000,isBot:false},
    ], ts:Date.now()-7200000 },
  { id:"p3", type:"text", status:"approved", pinned:false, isBot:false,
    title:"Scientists claim the moon is made of cheese",
    body:"A new peer-reviewed paper published today asserts that the lunar surface is 78% gouda, 14% cheddar, and 8% brie. NASA has not yet responded.",
    author:"NullByte", ac:"#ffd43b", community:"news", votes:234, reports:0, awards:[],
    comments:[], ts:Date.now()-3600000 },
  { id:"p4", type:"text", status:"approved", pinned:false, isBot:false,
    title:"What anonymity tools do you actually use daily?",
    body:"Beyond VPNs — Tor, Qubes OS, GrapheneOS? What is your real daily stack?",
    author:"CryptoMoth", ac:"#ff922b", community:"opsec", votes:412, reports:0, awards:[],
    comments:[], ts:Date.now()-21600000 },
  { id:"p5", type:"text", status:"approved", pinned:false, isBot:false,
    title:"Drinking 8 glasses of water per day is scientifically proven to be optimal",
    body:"Everyone knows you need exactly 8 glasses of water daily — it's basic health science that doctors universally agree on.",
    author:"IronVeil", ac:"#66d9e8", community:"tech", votes:156, reports:0, awards:[],
    comments:[], ts:Date.now()-900000 },
];

// ─── Icons ────────────────────────────────────────────────────────────────────
const I = {
  up:    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"/></svg>,
  down:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>,
  chat:  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  check: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  trash: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>,
  flag:  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>,
  moon:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  sun:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  save:  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>,
  bot:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M12 11V7"/><circle cx="12" cy="5" r="2"/><line x1="8" y1="15" x2="8" y2="17"/><line x1="16" y1="15" x2="16" y2="17"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/></svg>,
  spark: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  lens:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  x:     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  pin:   <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17z"/></svg>,
  img:   <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>,
};

const Btn = ({children,onClick,style={},disabled=false,title=""}) => (
  <button onClick={onClick} disabled={disabled} title={title}
    style={{cursor:disabled?"not-allowed":"pointer",border:"none",background:"none",color:"inherit",fontFamily:"inherit",padding:0,...style}}>
    {children}
  </button>
);

// ─── Bot Comment Card ─────────────────────────────────────────────────────────
function BotComment({ comment, dark }) {
  const border = dark ? "#1a1a28" : "#e5e5ef";
  const muted  = dark ? "#555570" : "#aaaabc";
  const isComedy = comment.botType === "comedy";
  const bot = isComedy ? COMEDY_BOT : FACTCHECK_BOT;
  const accentColor = bot.badgeColor;
  const accentBg    = bot.badgeBg;

  return (
    <div style={{
      background: dark ? (isComedy?"rgba(255,212,59,.04)":"rgba(116,192,252,.04)") : (isComedy?"rgba(255,212,59,.05)":"rgba(116,192,252,.05)"),
      border: `1px solid ${isComedy?"rgba(255,212,59,.25)":"rgba(116,192,252,.25)"}`,
      borderLeft: `3px solid ${accentColor}`,
      borderRadius: 10, padding: 14, marginBottom: 8,
      position: "relative",
    }}>
      {/* bot header */}
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:9,flexWrap:"wrap"}}>
        <div style={{width:22,height:22,borderRadius:"50%",background:`linear-gradient(135deg,${accentColor},${accentColor}88)`,
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:12}}>{bot.emoji}</div>
        <span style={{fontSize:12,color:accentColor,fontWeight:700}}>{bot.name}</span>
        <span style={{fontSize:10,background:accentBg,color:accentColor,border:`1px solid ${accentColor}44`,
          padding:"1px 7px",borderRadius:20,display:"flex",alignItems:"center",gap:4,fontWeight:600}}>
          {I.bot} {bot.badge}
        </span>
        <span style={{fontSize:11,color:muted}}>{ago(comment.ts)} ago</span>
      </div>

      {/* content */}
      {comment.loading ? (
        <div style={{display:"flex",alignItems:"center",gap:8,color:muted,fontSize:13}}>
          <div style={{display:"flex",gap:3}}>
            {[0,1,2].map(i=>(
              <div key={i} style={{width:6,height:6,borderRadius:"50%",background:accentColor,
                animation:`botPulse 1.2s ${i*0.2}s ease-in-out infinite`}}/>
            ))}
          </div>
          <span style={{fontSize:12}}>{isComedy?"Cooking up something funny…":"Cross-referencing facts…"}</span>
        </div>
      ) : (
        <p style={{fontSize:13,color:dark?"#dde":"#333",lineHeight:1.75,whiteSpace:"pre-wrap"}}>{comment.body}</p>
      )}

      {!comment.loading && (
        <div style={{display:"flex",alignItems:"center",gap:8,marginTop:10}}>
          <span style={{fontSize:11,color:muted,display:"flex",alignItems:"center",gap:4}}>
            {I.bot} AI-generated · {isComedy?"humor":"fact-check"}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Bot Control Panel ────────────────────────────────────────────────────────
function BotPanel({ posts, onComedyPost, onFactCheck, loadingComedy, loadingFact, dark, selectedPostId, onSelectPost }) {
  const bg     = dark ? "#0d0d15" : "#fff";
  const bg2    = dark ? "#111118" : "#f7f7ff";
  const border = dark ? "#1a1a28" : "#e5e5ef";
  const muted  = dark ? "#555570" : "#aaaabc";
  const text   = dark ? "#e0e0f0" : "#1a1a2e";
  const approvePosts = posts.filter(p=>p.status==="approved"&&!p.isBot);

  return (
    <div style={{background:bg,border:`1px solid ${border}`,borderRadius:14,overflow:"hidden",marginBottom:16}}>
      {/* header */}
      <div style={{background:dark?"linear-gradient(135deg,rgba(255,212,59,.08),rgba(116,192,252,.08))":"linear-gradient(135deg,rgba(255,212,59,.06),rgba(116,192,252,.06))",
        borderBottom:`1px solid ${border}`,padding:"14px 18px",display:"flex",alignItems:"center",gap:10}}>
        <div style={{display:"flex",gap:-4}}>
          <div style={{width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,#ffd43b,#ff922b)",
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,border:`2px solid ${bg}`,zIndex:2}}>😄</div>
          <div style={{width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,#74c0fc,#845ef7)",
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,border:`2px solid ${bg}`,marginLeft:-8,zIndex:1}}>🔬</div>
        </div>
        <div>
          <p style={{fontSize:14,fontWeight:700,color:text,margin:0,fontFamily:"'Syne',sans-serif"}}>AI Bots</p>
          <p style={{fontSize:11,color:muted,margin:0}}>Powered by Claude</p>
        </div>
        <div style={{marginLeft:"auto",display:"flex",gap:6}}>
          <span style={{fontSize:10,background:COMEDY_BOT.badgeBg,color:COMEDY_BOT.badgeColor,border:`1px solid ${COMEDY_BOT.badgeColor}44`,padding:"2px 8px",borderRadius:20}}>😄 Active</span>
          <span style={{fontSize:10,background:FACTCHECK_BOT.badgeBg,color:FACTCHECK_BOT.badgeColor,border:`1px solid ${FACTCHECK_BOT.badgeColor}44`,padding:"2px 8px",borderRadius:20}}>🔬 Active</span>
        </div>
      </div>

      <div style={{padding:16,display:"flex",flexDirection:"column",gap:12}}>
        {/* post selector */}
        <div>
          <label style={{fontSize:11,color:muted,textTransform:"uppercase",letterSpacing:1.5,display:"block",marginBottom:6}}>Target Post</label>
          <select value={selectedPostId} onChange={e=>onSelectPost(e.target.value)}
            style={{width:"100%",background:bg2,border:`1px solid ${border}`,borderRadius:8,padding:"8px 12px",
              color:text,fontSize:12,fontFamily:"inherit",outline:"none"}}>
            <option value="">— Select a post —</option>
            {approvePosts.map(p=>(
              <option key={p.id} value={p.id}>{p.title.slice(0,55)}{p.title.length>55?"…":""}</option>
            ))}
          </select>
        </div>

        {/* bot action buttons */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {/* Comedy bot */}
          <div style={{background:dark?"rgba(255,212,59,.06)":"rgba(255,212,59,.05)",border:"1px solid rgba(255,212,59,.2)",borderRadius:10,padding:14}}>
            <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
              <span style={{fontSize:20}}>😄</span>
              <div>
                <p style={{fontSize:13,fontWeight:700,color:"#ffd43b",margin:0}}>{COMEDY_BOT.name}</p>
                <p style={{fontSize:10,color:muted,margin:0}}>Comedy Bot</p>
              </div>
            </div>
            <p style={{fontSize:11,color:muted,marginBottom:12,lineHeight:1.6}}>
              Reads the post and fires back with a genuinely funny, on-topic comment.
            </p>
            <Btn onClick={()=>onComedyPost(selectedPostId)} disabled={!selectedPostId||loadingComedy}
              style={{width:"100%",padding:"8px 0",borderRadius:7,textAlign:"center",fontSize:12,fontWeight:700,
                background:!selectedPostId||loadingComedy?"rgba(255,212,59,.15)":"rgba(255,212,59,.9)",
                color:!selectedPostId||loadingComedy?"#886600":"#0a0a0f",
                border:"1px solid rgba(255,212,59,.4)",transition:"all .15s",fontFamily:"'Syne',sans-serif"}}>
              {loadingComedy?"🤣 Writing joke…":"😄 Make it funny"}
            </Btn>
          </div>

          {/* Fact-check bot */}
          <div style={{background:dark?"rgba(116,192,252,.06)":"rgba(116,192,252,.05)",border:"1px solid rgba(116,192,252,.2)",borderRadius:10,padding:14}}>
            <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
              <span style={{fontSize:20}}>🔬</span>
              <div>
                <p style={{fontSize:13,fontWeight:700,color:"#74c0fc",margin:0}}>{FACTCHECK_BOT.name}</p>
                <p style={{fontSize:10,color:muted,margin:0}}>Fact-Check Bot</p>
              </div>
            </div>
            <p style={{fontSize:11,color:muted,marginBottom:12,lineHeight:1.6}}>
              Analyzes claims in the post and delivers a clear verdict with sources.
            </p>
            <Btn onClick={()=>onFactCheck(selectedPostId)} disabled={!selectedPostId||loadingFact}
              style={{width:"100%",padding:"8px 0",borderRadius:7,textAlign:"center",fontSize:12,fontWeight:700,
                background:!selectedPostId||loadingFact?"rgba(116,192,252,.15)":"rgba(116,192,252,.9)",
                color:!selectedPostId||loadingFact?"#1a4488":"#0a0a0f",
                border:"1px solid rgba(116,192,252,.4)",transition:"all .15s",fontFamily:"'Syne',sans-serif"}}>
              {loadingFact?"🔍 Checking…":"🔬 Fact Check"}
            </Btn>
          </div>
        </div>

        {/* auto-mode toggle area */}
        <div style={{background:bg2,border:`1px solid ${border}`,borderRadius:8,padding:12,display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:8,height:8,borderRadius:"50%",background:"#69db7c",flexShrink:0,animation:"botPulse 2s infinite"}}/>
          <p style={{fontSize:11,color:muted,lineHeight:1.6}}>
            <strong style={{color:text}}>Auto-mode:</strong> Bots monitor new posts — ComedyBot jumps in when the vibe is right, TruthSpecter flags questionable claims automatically.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── PostCard ─────────────────────────────────────────────────────────────────
function PostCard({ post, onOpen, onVote, onSave, saved, dark, isMod, onModAction }) {
  const bg     = dark ? "#0d0d15" : "#ffffff";
  const border = dark ? (post.pinned?"rgba(255,212,59,.35)":"#1a1a28") : (post.pinned?"rgba(255,212,59,.4)":"#e5e5ef");
  const muted  = dark ? "#555570" : "#aaaabc";
  const text   = dark ? "#e0e0f0" : "#1a1a2e";

  const isComedyBot   = post.isBot && post.botType === "comedy";
  const isFactBot     = post.isBot && post.botType === "factcheck";

  return (
    <div style={{background:bg,border:`1px solid ${border}`,borderRadius:12,overflow:"hidden",marginBottom:9,
      transition:"box-shadow .15s",boxShadow:"none"}}
      onMouseEnter={e=>e.currentTarget.style.boxShadow=dark?"0 2px 20px rgba(0,0,0,.4)":"0 2px 16px rgba(0,0,0,.07)"}
      onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}>

      {post.pinned && (
        <div style={{background:"rgba(255,212,59,.07)",borderBottom:"1px solid rgba(255,212,59,.18)",
          padding:"4px 14px",fontSize:11,color:"#ffd43b",display:"flex",alignItems:"center",gap:5}}>
          {I.pin} Pinned by moderators
        </div>
      )}

      {/* Bot banner */}
      {post.isBot && (
        <div style={{background:isComedyBot?"rgba(255,212,59,.07)":"rgba(116,192,252,.07)",
          borderBottom:`1px solid ${isComedyBot?"rgba(255,212,59,.2)":"rgba(116,192,252,.2)"}`,
          padding:"5px 14px",display:"flex",alignItems:"center",gap:7}}>
          <span style={{fontSize:14}}>{isComedyBot?"😄":"🔬"}</span>
          <span style={{fontSize:11,color:isComedyBot?"#ffd43b":"#74c0fc",fontWeight:600}}>
            {isComedyBot?COMEDY_BOT.name:FACTCHECK_BOT.name}
          </span>
          <span style={{fontSize:10,background:isComedyBot?COMEDY_BOT.badgeBg:FACTCHECK_BOT.badgeBg,
            color:isComedyBot?COMEDY_BOT.badgeColor:FACTCHECK_BOT.badgeColor,
            border:`1px solid ${isComedyBot?COMEDY_BOT.badgeColor+"44":FACTCHECK_BOT.badgeColor+"44"}`,
            padding:"1px 7px",borderRadius:20,display:"flex",alignItems:"center",gap:3}}>
            {I.bot} {isComedyBot?"ComedyBot":"FactCheckBot"}
          </span>
          <span style={{fontSize:10,color:muted,marginLeft:"auto"}}>AI-generated · powered by Claude</span>
        </div>
      )}

      <div style={{padding:"12px 14px",display:"flex",gap:10}}>
        {/* vote */}
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,minWidth:32}}>
          <Btn onClick={e=>{e.stopPropagation();onVote(post.id,1);}} style={{color:muted,padding:3,borderRadius:4}}>{I.up}</Btn>
          <span style={{fontSize:12,fontWeight:700,color:post.votes>0?"#00ffb2":post.votes<0?"#ff6b6b":muted}}>
            {post.votes>999?`${(post.votes/1000).toFixed(1)}k`:post.votes}
          </span>
          <Btn onClick={e=>{e.stopPropagation();onVote(post.id,-1);}} style={{color:muted,padding:3,borderRadius:4}}>{I.down}</Btn>
        </div>

        {/* content */}
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6,flexWrap:"wrap"}}>
            <span style={{fontSize:10,background:dark?"#0f1f19":"#e8fdf4",color:"#00ffb2",padding:"1px 7px",
              borderRadius:10,border:"1px solid rgba(0,255,178,.25)"}}>#{post.community}</span>
            <span style={{fontSize:11,color:post.isBot?(isComedyBot?COMEDY_BOT.color:FACTCHECK_BOT.color):post.ac,fontWeight:600}}>
              {post.isBot?(isComedyBot?COMEDY_BOT.name:FACTCHECK_BOT.name):post.author}
            </span>
            <span style={{fontSize:11,color:muted}}>{ago(post.ts)} ago</span>
          </div>

          <p onClick={()=>onOpen(post)} style={{fontSize:14,fontWeight:600,color:text,lineHeight:1.4,marginBottom:post.body?6:0,cursor:"pointer",
            display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{post.title}</p>
          {post.body && <p style={{fontSize:12,color:muted,lineHeight:1.6,
            display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{post.body}</p>}

          <div style={{marginTop:9,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            <Btn onClick={()=>onOpen(post)} style={{fontSize:12,color:muted,display:"flex",alignItems:"center",gap:4,
              padding:"3px 8px",borderRadius:6,border:`1px solid ${dark?"#222":"#eee"}`}}>
              {I.chat} {post.comments.length}
            </Btn>
            <Btn onClick={e=>{e.stopPropagation();onSave(post.id);}} style={{fontSize:12,
              color:saved?"#845ef7":muted,display:"flex",alignItems:"center",gap:4,
              padding:"3px 8px",borderRadius:6,border:`1px solid ${saved?dark?"#2a1a4a":"#e0d5ff":dark?"#222":"#eee"}`}}>
              {I.save} {saved?"Saved":"Save"}
            </Btn>
            {isMod && post.status!=="removed" && (
              <Btn onClick={e=>{e.stopPropagation();onModAction(post.id,"remove");}}
                style={{fontSize:11,color:"#ff6b6b",display:"flex",alignItems:"center",gap:3,
                  padding:"2px 8px",borderRadius:5,border:"1px solid rgba(255,107,107,.2)"}}>
                {I.trash} Remove
              </Btn>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function AnonBoard() {
  const [me]            = useState(()=>({name:rand(ANON_NAMES),color:rand(ANON_COLORS)}));
  const [dark, setDark]           = useState(true);
  const [role, setRole]           = useState("anon");
  const [posts, setPosts]         = useState(SEED);
  const [saved, setSaved]         = useState([]);
  const [view, setView]           = useState("feed");
  const [activePost, setAP]       = useState(null);
  const [comm, setComm]           = useState("all");
  const [sort, setSort]           = useState("hot");
  const [search, setSearch]       = useState("");
  const [newPost, setNewPost]     = useState({title:"",body:"",community:"privacy",type:"text"});
  const [newComment, setNewComment] = useState("");
  const [toast, setToast]         = useState(null);
  const [showVerify, setShowVerify] = useState(false);
  // Bot state
  const [selectedPostId, setSelectedPostId] = useState("");
  const [loadingComedy, setLoadingComedy]   = useState(false);
  const [loadingFact,   setLoadingFact]     = useState(false);
  const [autoBot, setAutoBot]               = useState(true);
  const autoRef = useRef(null);

  const isMod   = role === "mod";
  const bg      = dark ? "#08080f" : "#f3f3fb";
  const bg2     = dark ? "#0d0d15" : "#ffffff";
  const border  = dark ? "#1a1a28" : "#e5e5ef";
  const muted   = dark ? "#555570" : "#aaaabc";
  const text    = dark ? "#e0e0f0" : "#1a1a2e";

  const showToast = (msg, color="#00ffb2") => { setToast({msg,color}); setTimeout(()=>setToast(null),2400); };

  // ── Auto-bot: watch for new non-bot posts and react ──────────────────────
  useEffect(()=>{
    if(!autoBot) return;
    const latestHuman = posts.filter(p=>!p.isBot&&p.status==="approved")
      .sort((a,b)=>b.ts-a.ts)[0];
    if(!latestHuman) return;
    const alreadyHasBot = posts.some(p=>p.isBot&&p.autoFor===latestHuman.id);
    if(alreadyHasBot) return;

    // Debounce: only fire 5s after the latest post
    if(autoRef.current) clearTimeout(autoRef.current);
    autoRef.current = setTimeout(async()=>{
      // 50% chance comedy, 50% factcheck for auto-mode
      const doComedy = Math.random() > 0.5;
      if(doComedy) await runComedyBot(latestHuman.id, true);
      else await runFactBot(latestHuman.id, true);
    }, 5000);
    return ()=>{ if(autoRef.current) clearTimeout(autoRef.current); };
  }, [posts, autoBot]);

  // ── Comedy bot ─────────────────────────────────────────────────────────────
  async function runComedyBot(postId, isAuto=false) {
    const post = posts.find(p=>p.id===postId);
    if(!post) return;
    if(!isAuto) setLoadingComedy(true);

    // Add loading comment
    const tempId = uid();
    setPosts(prev=>prev.map(p=>p.id===postId
      ? {...p, comments:[...p.comments,{id:tempId,botType:"comedy",loading:true,ts:Date.now(),isBot:true,body:""}]}
      : p
    ));

    try {
      const response = await callClaude(
        `You are GiggleGhost, a genuinely funny anonymous community bot on AnonBoard — a privacy-focused Reddit alternative.
Your job: write ONE sharp, witty comment in response to a post. 
Rules:
- Be actually funny. Dry wit, absurdist humor, or clever wordplay — pick your poison.
- Keep it SHORT: 1-3 sentences max. Punchy beats rambling.
- Stay on-topic. The funnier because it's relevant.
- Never explain the joke.
- Never be mean-spirited or offensive.
- Sound like a real human community member, not a bot.
- No emojis overload — one max if it helps.`,
        `Post title: "${post.title}"\nPost body: "${post.body || "(no body)"}"\nCommunity: #${post.community}\n\nWrite your funny comment:`
      );
      setPosts(prev=>prev.map(p=>p.id!==postId?p:{
        ...p,
        comments:p.comments.map(c=>c.id===tempId
          ? {id:tempId,author:COMEDY_BOT.name,ac:COMEDY_BOT.color,body:response.trim(),
             votes:Math.floor(Math.random()*80)+5,ts:Date.now(),isBot:true,botType:"comedy",loading:false,autoFor:postId}
          : c)
      }));
      showToast("😄 GiggleGhost dropped a joke!", "#ffd43b");
    } catch(e) {
      setPosts(prev=>prev.map(p=>p.id!==postId?p:{...p,comments:p.comments.filter(c=>c.id!==tempId)}));
      showToast("Bot API error — check connection","#ff6b6b");
    }
    if(!isAuto) setLoadingComedy(false);
  }

  // ── Fact-check bot ──────────────────────────────────────────────────────────
  async function runFactBot(postId, isAuto=false) {
    const post = posts.find(p=>p.id===postId);
    if(!post) return;
    if(!isAuto) setLoadingFact(true);

    const tempId = uid();
    setPosts(prev=>prev.map(p=>p.id===postId
      ? {...p, comments:[...p.comments,{id:tempId,botType:"factcheck",loading:true,ts:Date.now(),isBot:true,body:""}]}
      : p
    ));

    try {
      const response = await callClaude(
        `You are TruthSpecter, a calm and rigorous fact-checking bot on AnonBoard — a privacy-focused Reddit alternative.
Your job: analyze the factual claims in a post and deliver a concise verdict.
Format your response EXACTLY like this:

VERDICT: [✅ Accurate / ⚠️ Misleading / ❌ False / 🔘 Unverifiable / 📊 Partially True]

ANALYSIS: [2-4 sentences breaking down which claims are true, false, or nuanced. Be specific. Use plain language.]

SOURCES: [Name 1-3 types of credible sources that support your analysis, e.g. "peer-reviewed studies", "NASA data", "WHO guidelines"]

Rules:
- Be objective and calm, never preachy.
- If the post is clearly satire or humor, note that.
- If you're genuinely unsure, say so.
- Keep the whole response under 120 words.`,
        `Post title: "${post.title}"\nPost body: "${post.body || "(no body)"}"\nCommunity: #${post.community}\n\nFact-check this post:`
      );
      setPosts(prev=>prev.map(p=>p.id!==postId?p:{
        ...p,
        comments:p.comments.map(c=>c.id===tempId
          ? {id:tempId,author:FACTCHECK_BOT.name,ac:FACTCHECK_BOT.color,body:response.trim(),
             votes:Math.floor(Math.random()*120)+20,ts:Date.now(),isBot:true,botType:"factcheck",loading:false,autoFor:postId}
          : c)
      }));
      showToast("🔬 TruthSpecter filed a fact-check!", "#74c0fc");
    } catch(e) {
      setPosts(prev=>prev.map(p=>p.id!==postId?p:{...p,comments:p.comments.filter(c=>c.id!==tempId)}));
      showToast("Bot API error — check connection","#ff6b6b");
    }
    if(!isAuto) setLoadingFact(false);
  }

  function vote(postId,dir){ setPosts(prev=>prev.map(p=>p.id!==postId?p:{...p,votes:p.votes+dir})); }
  function toggleSave(postId){ setSaved(s=>s.includes(postId)?s.filter(x=>x!==postId):[...s,postId]); showToast("🔖 Saved!","#845ef7"); }
  function modAction(postId,action){ setPosts(prev=>prev.map(p=>p.id!==postId?p:{...p,status:action==="approve"?"approved":"removed"})); }

  function submitPost(){
    if(!newPost.title.trim()) return;
    const p={id:uid(),...newPost,author:me.name,ac:me.color,votes:1,comments:[],reports:0,awards:[],
      status:isMod?"approved":"pending",pinned:false,isBot:false,ts:Date.now()};
    setPosts(prev=>[p,...prev]);
    setNewPost({title:"",body:"",community:"privacy",type:"text"});
    setView("feed");
    showToast(isMod?"Post published! ✓":"Submitted for review 📋");
  }

  function submitComment(){
    if(!newComment.trim()||!activePost) return;
    const c={id:uid(),author:me.name,ac:me.color,body:newComment,votes:1,ts:Date.now(),isBot:false};
    setPosts(prev=>prev.map(p=>p.id===activePost.id?{...p,comments:[...p.comments,c]}:p));
    setAP(p=>({...p,comments:[...p.comments,c]}));
    setNewComment("");
  }

  const visible = posts
    .filter(p=>isMod?true:p.status==="approved")
    .filter(p=>comm==="all"||p.community===comm)
    .filter(p=>!search||(p.title+p.body+p.author).toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>a.pinned&&!b.pinned?-1:!a.pinned&&b.pinned?1:sort==="hot"?b.votes-a.votes:b.ts-a.ts);

  const currentPost = activePost ? posts.find(p=>p.id===activePost.id)||activePost : null;

  return (
    <div style={{minHeight:"100vh",background:bg,color:text,fontFamily:"'IBM Plex Mono','Courier New',monospace",
      display:"flex",flexDirection:"column",transition:"background .25s,color .25s"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Syne:wght@700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:4px;} ::-webkit-scrollbar-thumb{background:#333;border-radius:2px;}
        .fi{animation:fadeIn .22s ease;} @keyframes fadeIn{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
        .pulse{animation:pp 2s infinite;} @keyframes pp{0%,100%{opacity:1}50%{opacity:.3}}
        @keyframes botPulse{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}
        input,textarea,select{color-scheme:dark;} textarea{resize:vertical;}
      `}</style>

      {/* TOAST */}
      {toast&&<div style={{position:"fixed",bottom:24,left:"50%",transform:"translateX(-50%)",background:toast.color,
        color:"#0a0a0f",padding:"10px 22px",borderRadius:30,fontSize:13,fontWeight:700,zIndex:999,
        boxShadow:"0 4px 24px rgba(0,0,0,.4)",whiteSpace:"nowrap"}}>{toast.msg}</div>}

      {/* HEADER */}
      <header style={{background:dark?"rgba(8,8,15,.94)":"rgba(255,255,255,.94)",backdropFilter:"blur(16px)",
        borderBottom:`1px solid ${border}`,position:"sticky",top:0,zIndex:100,padding:"0 16px"}}>
        <div style={{maxWidth:1160,margin:"0 auto",height:54,display:"flex",alignItems:"center",gap:12}}>
          <Btn onClick={()=>setView("feed")} style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:30,height:30,background:"linear-gradient(135deg,#00ffb2,#00b4d8)",borderRadius:8,
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:15}}>👁</div>
            <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:17,letterSpacing:"-.5px",color:text}}>
              anon<span style={{color:"#00ffb2"}}>board</span>
            </span>
          </Btn>

          {/* search */}
          <div style={{flex:1,maxWidth:320}}>
            <div style={{display:"flex",alignItems:"center",background:dark?"#111":"#f0f0f8",border:`1px solid ${border}`,
              borderRadius:8,padding:"5px 10px",gap:6}}>
              {I.lens}
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…"
                style={{background:"none",border:"none",outline:"none",color:text,fontSize:13,fontFamily:"inherit",flex:1,minWidth:0}}/>
              {search&&<Btn onClick={()=>setSearch("")} style={{color:muted}}>{I.x}</Btn>}
            </div>
          </div>

          <div style={{flex:1}}/>

          {/* bots indicator */}
          <div style={{display:"flex",alignItems:"center",gap:6,background:dark?"rgba(255,212,59,.07)":"rgba(255,212,59,.05)",
            border:"1px solid rgba(255,212,59,.2)",borderRadius:20,padding:"4px 12px"}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:"#69db7c",animation:"pp 2s infinite"}}/>
            <span style={{fontSize:11,color:"#ffd43b"}}>😄 😄</span>
            <span style={{fontSize:11,color:muted}}>2 bots active</span>
          </div>

          <Btn onClick={()=>setDark(d=>!d)} style={{width:32,height:32,borderRadius:7,border:`1px solid ${border}`,
            display:"flex",alignItems:"center",justifyContent:"center",color:muted,background:dark?"#111":"#f0f0f8"}}>
            {dark?I.sun:I.moon}
          </Btn>

          {/* identity */}
          <div style={{display:"flex",alignItems:"center",gap:7,background:dark?"#111":"#f0f0f8",
            border:`1px solid ${border}`,borderRadius:20,padding:"4px 11px 4px 7px"}}>
            <div style={{width:16,height:16,borderRadius:"50%",background:me.color}}/>
            <span style={{fontSize:11,color:me.color,fontWeight:600}}>{me.name}</span>
            {role!=="anon"&&<span style={{fontSize:10,background:isMod?"rgba(132,94,247,.15)":"rgba(0,255,178,.1)",
              color:isMod?"#845ef7":"#00ffb2",padding:"1px 6px",borderRadius:8}}>{role}</span>}
            <span className="pulse" style={{width:6,height:6,borderRadius:"50%",background:"#00ffb2"}}/>
          </div>

          {role==="anon"&&<Btn onClick={()=>setShowVerify(true)} style={{fontSize:12,color:"#00ffb2",border:"1px solid rgba(0,255,178,.3)",
            borderRadius:7,padding:"5px 10px",background:"rgba(0,255,178,.05)"}}>{I.check} Verify</Btn>}

          <Btn onClick={()=>setView("submit")} style={{background:"#00ffb2",color:"#0a0a0f",padding:"6px 14px",
            borderRadius:7,fontSize:12,fontWeight:700,fontFamily:"'Syne',sans-serif"}}>+ Post</Btn>
        </div>
      </header>

      {/* VERIFY MODAL */}
      {showVerify&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.8)",zIndex:999,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
          <div style={{background:bg2,border:`1px solid ${border}`,borderRadius:16,padding:28,maxWidth:360,width:"100%"}}>
            <h3 style={{fontSize:15,fontWeight:700,color:text,marginBottom:16}}>🧩 Human Check</h3>
            <p style={{fontSize:13,color:muted,marginBottom:14}}>{PUZZLES[0].q}</p>
            <input autoFocus placeholder="Answer…" onKeyDown={e=>{
              if(e.key==="Enter"){ if(e.target.value.toLowerCase()===PUZZLES[0].a){setRole("verified");setShowVerify(false);showToast("Verified! ✅");} else showToast("Wrong answer","#ff6b6b"); }
            }} style={{width:"100%",background:dark?"#111":"#f7f7ff",border:`1px solid ${border}`,borderRadius:7,
              padding:"9px 12px",color:text,fontSize:14,fontFamily:"inherit",outline:"none",marginBottom:12}}/>
            <div style={{display:"flex",gap:8}}>
              <Btn onClick={()=>setShowVerify(false)} style={{flex:1,padding:"9px 0",borderRadius:7,border:`1px solid ${border}`,color:muted,fontSize:13,textAlign:"center"}}>Cancel</Btn>
            </div>
          </div>
        </div>
      )}

      {/* BODY */}
      <div style={{maxWidth:1160,margin:"0 auto",width:"100%",padding:"20px 16px",display:"flex",gap:20,flex:1}}>

        {/* LEFT SIDEBAR */}
        <aside style={{width:175,flexShrink:0}}>
          <div style={{position:"sticky",top:68}}>
            <p style={{fontSize:10,color:muted,textTransform:"uppercase",letterSpacing:2,marginBottom:10}}>Communities</p>
            {COMMUNITIES.map(c=>(
              <Btn key={c} onClick={()=>{setComm(c);setView("feed");}}
                style={{display:"block",width:"100%",textAlign:"left",padding:"6px 10px",borderRadius:7,marginBottom:3,fontSize:12,
                  color:comm===c?"#00ffb2":muted,background:comm===c?(dark?"#0f1f19":"#e8fdf4"):"transparent",
                  border:comm===c?"1px solid rgba(0,255,178,.25)":"1px solid transparent",transition:"all .12s"}}>
                {c==="all"?"🌐 all":`# ${c}`}
              </Btn>
            ))}
          </div>
        </aside>

        {/* MAIN */}
        <main style={{flex:1,minWidth:0}}>

          {/* FEED */}
          {view==="feed"&&(
            <div className="fi">
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:8}}>
                <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:800,color:text}}>
                  {comm==="all"?"All posts":`# ${comm}`}
                  {search&&<span style={{fontSize:12,color:muted,fontWeight:400,marginLeft:8}}>· "{search}"</span>}
                </h1>
                <div style={{display:"flex",gap:4}}>
                  {["hot","new"].map(s=>(
                    <Btn key={s} onClick={()=>setSort(s)} style={{padding:"4px 12px",borderRadius:20,fontSize:12,
                      background:sort===s?(dark?"#1e1e2e":"#e8e8f8"):"transparent",color:sort===s?"#00ffb2":muted,
                      border:`1px solid ${sort===s?(dark?"#2a2a3a":"#d0d0ea"):"transparent"}`}}>
                      {s==="hot"?"🔥 hot":"✨ new"}</Btn>
                  ))}
                </div>
              </div>
              {visible.length===0&&<div style={{textAlign:"center",padding:60,color:muted}}><div style={{fontSize:48,marginBottom:12}}>👻</div><p>Nothing here yet.</p></div>}
              {visible.map(post=>(
                <PostCard key={post.id} post={post} dark={dark}
                  onOpen={p=>{setAP(p);setView("post");}}
                  onVote={vote} onSave={toggleSave} saved={saved.includes(post.id)}
                  isMod={isMod} onModAction={modAction}/>
              ))}
            </div>
          )}

          {/* POST DETAIL */}
          {view==="post"&&currentPost&&(
            <div className="fi">
              <Btn onClick={()=>setView("feed")} style={{fontSize:12,color:muted,marginBottom:14,display:"flex",alignItems:"center",gap:5}}>← back</Btn>
              <div style={{background:bg2,border:`1px solid ${border}`,borderRadius:12,padding:20,marginBottom:12}}>
                <div style={{display:"flex",gap:6,marginBottom:10,flexWrap:"wrap",alignItems:"center"}}>
                  <span style={{fontSize:10,color:"#00ffb2",background:dark?"#0f1f19":"#e8fdf4",padding:"1px 7px",borderRadius:10,border:"1px solid rgba(0,255,178,.25)"}}>#{currentPost.community}</span>
                  <span style={{fontSize:12,color:currentPost.ac,fontWeight:600}}>{currentPost.author}</span>
                  <span style={{fontSize:11,color:muted}}>{ago(currentPost.ts)} ago</span>
                </div>
                <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,marginBottom:12,lineHeight:1.3,color:text}}>{currentPost.title}</h1>
                {currentPost.body&&<p style={{fontSize:14,color:dark?"#aaa":"#555",lineHeight:1.8,marginBottom:16}}>{currentPost.body}</p>}
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <Btn onClick={()=>vote(currentPost.id,1)} style={{color:muted}}>{I.up}</Btn>
                  <span style={{fontSize:14,fontWeight:700,color:"#00ffb2"}}>{currentPost.votes}</span>
                  <Btn onClick={()=>vote(currentPost.id,-1)} style={{color:muted}}>{I.down}</Btn>
                </div>
              </div>

              {/* Bot actions on this post */}
              <div style={{background:dark?"rgba(0,0,0,.3)":"rgba(255,255,255,.6)",border:`1px solid ${border}`,
                borderRadius:10,padding:14,marginBottom:14,display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
                <span style={{fontSize:12,color:muted,marginRight:4}}>🤖 Run bots on this post:</span>
                <Btn onClick={()=>runComedyBot(currentPost.id)} disabled={loadingComedy}
                  style={{padding:"5px 14px",borderRadius:7,fontSize:12,fontWeight:700,
                    background:loadingComedy?"rgba(255,212,59,.15)":"rgba(255,212,59,.85)",
                    color:loadingComedy?"#886600":"#0a0a0f",border:"1px solid rgba(255,212,59,.4)"}}>
                  {loadingComedy?"🤣 Writing…":"😄 Make it funny"}
                </Btn>
                <Btn onClick={()=>runFactBot(currentPost.id)} disabled={loadingFact}
                  style={{padding:"5px 14px",borderRadius:7,fontSize:12,fontWeight:700,
                    background:loadingFact?"rgba(116,192,252,.15)":"rgba(116,192,252,.85)",
                    color:loadingFact?"#1a4488":"#0a0a0f",border:"1px solid rgba(116,192,252,.4)"}}>
                  {loadingFact?"🔍 Checking…":"🔬 Fact Check"}
                </Btn>
              </div>

              {/* comment box */}
              <div style={{background:bg2,border:`1px solid ${border}`,borderRadius:10,padding:16,marginBottom:12}}>
                <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:10}}>
                  <div style={{width:15,height:15,borderRadius:"50%",background:me.color}}/>
                  <span style={{fontSize:12,color:me.color,fontWeight:600}}>{me.name}</span>
                  <span style={{fontSize:10,color:muted}}>(anonymous)</span>
                </div>
                <textarea value={newComment} onChange={e=>setNewComment(e.target.value)} placeholder="Add a comment…"
                  style={{width:"100%",background:dark?"#0a0a10":"#f7f7ff",border:`1px solid ${border}`,
                    borderRadius:7,padding:10,color:text,fontSize:13,fontFamily:"inherit",minHeight:75,outline:"none"}}/>
                <div style={{display:"flex",justifyContent:"flex-end",marginTop:8}}>
                  <Btn onClick={submitComment} style={{background:"#00ffb2",color:"#0a0a0f",padding:"6px 18px",borderRadius:7,fontSize:12,fontWeight:700,fontFamily:"'Syne',sans-serif"}}>Comment</Btn>
                </div>
              </div>

              {/* comments + bot comments */}
              {currentPost.comments.length===0&&<div style={{textAlign:"center",padding:28,color:muted,fontSize:13}}>No comments yet.</div>}
              {currentPost.comments.map(c=>(
                c.isBot ? (
                  <BotComment key={c.id} comment={c} dark={dark}/>
                ) : (
                  <div key={c.id} style={{background:bg2,border:`1px solid ${border}`,borderLeft:`3px solid ${c.ac}`,borderRadius:10,padding:14,marginBottom:8}}>
                    <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:7}}>
                      <div style={{width:13,height:13,borderRadius:"50%",background:c.ac}}/>
                      <span style={{fontSize:12,color:c.ac,fontWeight:600}}>{c.author}</span>
                      <span style={{fontSize:11,color:muted}}>{ago(c.ts)} ago</span>
                    </div>
                    <p style={{fontSize:13,color:dark?"#bbb":"#444",lineHeight:1.65}}>{c.body}</p>
                    <div style={{display:"flex",alignItems:"center",gap:7,marginTop:8}}>
                      <Btn style={{color:muted}}>{I.up}</Btn>
                      <span style={{fontSize:12,color:"#00ffb2"}}>{c.votes}</span>
                      <Btn style={{color:muted}}>{I.down}</Btn>
                    </div>
                  </div>
                )
              ))}
            </div>
          )}

          {/* SUBMIT */}
          {view==="submit"&&(
            <div className="fi" style={{maxWidth:580}}>
              <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:18,fontWeight:800,marginBottom:16,color:text}}>Create a post</h1>
              <div style={{marginBottom:11}}>
                <label style={{fontSize:10,color:muted,textTransform:"uppercase",letterSpacing:1,display:"block",marginBottom:5}}>Community</label>
                <select value={newPost.community} onChange={e=>setNewPost(p=>({...p,community:e.target.value}))}
                  style={{width:"100%",background:dark?"#0d0d15":"#fff",border:`1px solid ${border}`,borderRadius:7,padding:"8px 12px",color:text,fontSize:13,fontFamily:"inherit",outline:"none"}}>
                  {COMMUNITIES.filter(c=>c!=="all").map(c=><option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{marginBottom:11}}>
                <label style={{fontSize:10,color:muted,textTransform:"uppercase",letterSpacing:1,display:"block",marginBottom:5}}>Title</label>
                <input value={newPost.title} onChange={e=>setNewPost(p=>({...p,title:e.target.value}))} maxLength={200}
                  placeholder="What's on your mind?" style={{width:"100%",background:dark?"#0d0d15":"#fff",border:`1px solid ${border}`,borderRadius:7,padding:"9px 12px",color:text,fontSize:14,fontFamily:"inherit",outline:"none"}}/>
              </div>
              <div style={{marginBottom:14}}>
                <label style={{fontSize:10,color:muted,textTransform:"uppercase",letterSpacing:1,display:"block",marginBottom:5}}>Body</label>
                <textarea value={newPost.body} onChange={e=>setNewPost(p=>({...p,body:e.target.value}))}
                  placeholder="More details…" style={{width:"100%",background:dark?"#0d0d15":"#fff",border:`1px solid ${border}`,borderRadius:7,padding:"9px 12px",color:text,fontSize:13,fontFamily:"inherit",outline:"none",minHeight:100}}/>
              </div>
              <div style={{display:"flex",gap:10,marginBottom:12}}>
                <Btn onClick={submitPost} disabled={!newPost.title.trim()}
                  style={{background:newPost.title.trim()?"#00ffb2":"#1a1a28",color:newPost.title.trim()?"#0a0a0f":"#444",
                    padding:"10px 24px",borderRadius:7,fontSize:13,fontWeight:700,fontFamily:"'Syne',sans-serif"}}>
                  Post anonymously</Btn>
                <Btn onClick={()=>setView("feed")} style={{color:muted,padding:"10px 14px",fontSize:13}}>Cancel</Btn>
              </div>
            </div>
          )}
        </main>

        {/* RIGHT SIDEBAR — BOT PANEL */}
        <aside style={{width:270,flexShrink:0}}>
          <div style={{position:"sticky",top:68}}>
            <BotPanel
              posts={posts}
              onComedyPost={runComedyBot}
              onFactCheck={runFactBot}
              loadingComedy={loadingComedy}
              loadingFact={loadingFact}
              dark={dark}
              selectedPostId={selectedPostId}
              onSelectPost={setSelectedPostId}
            />

            {/* auto-bot toggle */}
            <div style={{background:bg2,border:`1px solid ${border}`,borderRadius:12,padding:14}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                <p style={{fontSize:13,fontWeight:600,color:text}}>Auto-mode</p>
                <Btn onClick={()=>setAutoBot(v=>!v)}
                  style={{width:40,height:22,borderRadius:11,background:autoBot?"#00ffb2":"#333",transition:"background .2s",position:"relative",flexShrink:0}}>
                  <div style={{width:16,height:16,borderRadius:"50%",background:"#fff",position:"absolute",
                    top:3,transition:"left .2s",left:autoBot?"21px":"3px"}}/>
                </Btn>
              </div>
              <p style={{fontSize:11,color:muted,lineHeight:1.65}}>
                {autoBot
                  ? "🟢 Bots are watching. A bot will automatically respond to new posts within ~5 seconds."
                  : "⚫ Bots are paused. Use the panel above to run them manually."}
              </p>
            </div>

            {/* bot status cards */}
            <div style={{marginTop:12,display:"flex",flexDirection:"column",gap:8}}>
              {[
                {bot:COMEDY_BOT,desc:"Drops witty, on-topic jokes on posts where the vibe is right."},
                {bot:FACTCHECK_BOT,desc:"Analyzes claims and delivers a VERDICT with sources."},
              ].map(({bot,desc})=>(
                <div key={bot.name} style={{background:bg2,border:`1px solid ${border}`,borderRadius:10,padding:12,display:"flex",gap:10}}>
                  <div style={{width:34,height:34,borderRadius:"50%",background:`linear-gradient(135deg,${bot.color},${bot.color}88)`,
                    display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>{bot.emoji}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <p style={{fontSize:12,fontWeight:700,color:bot.color,margin:0}}>{bot.name}</p>
                    <p style={{fontSize:10,color:muted,margin:"3px 0 0",lineHeight:1.5}}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <footer style={{borderTop:`1px solid ${border}`,padding:14,textAlign:"center",fontSize:11,color:muted}}>
        anonboard · no accounts · no biometrics · 2 AI bots active · community moderated
      </footer>
    </div>
  );
}
