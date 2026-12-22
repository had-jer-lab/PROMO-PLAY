import {useEffect,useState} from 'react'

async function api(url, corps, headers) {
  const r = await fetch('/api/'+url, corps ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corps)} : {headers})
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.erreur || 'Le serveur ne répond pas. Réessaie.')
  return d
}
const lire = k => { try { return localStorage.getItem(k) } catch { return '' } }
const ecrire = (k,v) => { try { localStorage.setItem(k,v) } catch {} }
function useApi(url, headers) {
  const [e,set] = useState({})
  useEffect(() => { api(url,null,headers).then(data => set({data}), x => set({err:x.message})) },[url])
  return e
}
const Etat = ({err}) => <p role="status">{err || 'Chargement…'}</p>
const Noms = ({value,onChange,sauf}) => {
  const {data=[]} = useApi('noms/')
  return <select className="champ" aria-label="Ton nom" value={value} onChange={e => onChange(e.target.value)}>
    <option value="">Choisis ton nom</option>{data.filter(n => n !== sauf).map(n => <option key={n}>{n}</option>)}</select>
}

const IDEES = ['Quelle est ma couleur préférée ?','Mon plat préféré ?','Ma boisson préférée ?','Mon module préféré ?','La ville que je rêve de visiter ?','Mon animal préféré ?','Ma saison préférée ?','Mon passe-temps favori ?','Ce qui m’énerve le plus ?','Mon emoji préféré ?']

function Creer() {
  const [creator,setCreator] = useState('')
  const [title,setTitle] = useState('')
  const [code,setCode] = useState('')
  const [qs,setQs] = useState(IDEES.map(text => ({text,options:['','','',''],correct:null})))
  const [msg,setMsg] = useState('')
  const [envoi,setEnvoi] = useState(false)
  const maj = (i,v) => setQs(qs.map((q,j) => j === i ? {...q,...v} : q))
  const publier = async e => {
    e.preventDefault()
    const i = qs.findIndex(q => !q.text.trim() || q.options.some(o => !o.trim()) || q.correct === null)
    if (!creator) return setMsg('Choisis ton nom.')
    if (i >= 0) return setMsg(`La question ${i+1} est incomplète : 4 choix et la bonne réponse cochée.`)
    setEnvoi(true)
    try {
      const d = await api('challenges/',{creator,title,code,questions:qs})
      ecrire('token'+d.id,d.token); location.hash = `#/details/${d.id}/${d.token}`
    } catch (x) { setMsg(x.message); setEnvoi(false) }
  }
  return <form onSubmit={publier} className="mx-auto max-w-xl space-y-4">
    <h1 className="text-3xl">Crée ton quiz</h1>
    <Noms value={creator} onChange={setCreator}/>
    <input className="champ" maxLength={100} placeholder="Titre (facultatif)" value={title} onChange={e => setTitle(e.target.value)}/>
    <p>Écris 4 choix par question et coche ta vraie réponse.</p>
    {qs.map((q,i) => <fieldset key={i} className="carte space-y-2">
      <legend className="sr-only">Question {i+1}</legend>
      <label className="block font-semibold">Question {i+1}<input className="champ" maxLength={200} value={q.text} onChange={e => maj(i,{text:e.target.value})}/></label>
      {q.options.map((o,j) => <div key={j} className="flex gap-2">
        <input type="radio" name={'q'+i} className="w-6 accent-rose" aria-label={`Bonne réponse : choix ${j+1}`} checked={q.correct === j} onChange={() => maj(i,{correct:j})}/>
        <input className="champ" maxLength={100} placeholder={'Choix '+(j+1)} value={o} onChange={e => maj(i,{options:q.options.map((x,k) => k === j ? e.target.value : x)})}/>
      </div>)}
    </fieldset>)}
    <input type="password" className="champ" placeholder="Code de la promo" value={code} onChange={e => setCode(e.target.value)}/>
    <p role="alert" className="text-rose">{msg}</p>
    <button className="btn" disabled={envoi}>Publier mon quiz</button>
  </form>
}

function Jouer({id}) {
  const {data:c,err} = useApi(`challenges/${id}/`)
  const [name,setName] = useState('')
  const [code,setCode] = useState('')
  const [n,setN] = useState(-1)
  const [rep,setRep] = useState({})
  const [msg,setMsg] = useState('')
  const [score,setScore] = useState(null)
  const [envoi,setEnvoi] = useState(false)
  if (!c) return <Etat err={err}/>
  const commencer = () => !name ? setMsg('Choisis ton nom.') : c.classement.some(x => x.name === name) ? setMsg('Tu as déjà participé à ce quiz 💕') : (setMsg(''),setN(0))
  const envoyer = async () => {
    setEnvoi(true)
    try { setScore((await api(`challenges/${id}/submit/`,{name,code,answers:rep})).score) }
    catch (x) { setMsg(x.message); setEnvoi(false) }
  }
  if (score !== null) return <div className="carte mx-auto max-w-md text-center">
    {score >= 5 && [...Array(24)].map((_,i) => <span key={i} className="confetti" style={{left:i*4.1+'%',animationDelay:(i%6)*0.2+'s'}}>{['🎉','💖','✨'][i%3]}</span>)}
    <p>{name}, tu as obtenu</p><p className="my-3 text-7xl text-rose">{score}/10</p>
    <p className="mb-5">{score >= 8 ? 'Tu la connais par cœur !' : score >= 5 ? 'Belle complicité !' : 'Il est temps de prendre un café ensemble ☕'}</p>
    <a className="btn" href={'#/classement/'+id}>Voir le classement</a></div>
  const q = c.questions[n]
  return <div className="mx-auto max-w-xl space-y-4">
    <h1 className="text-3xl break-words">{c.title}</h1><p>Un quiz de {c.creator}</p>
    {n < 0 ? <><Noms value={name} onChange={setName} sauf={c.creator}/>
      <input type="password" className="champ" placeholder="Code de la promo" value={code} onChange={e => setCode(e.target.value)}/>
      <button className="btn" onClick={commencer}>Commencer</button></>
    : n < 10 ? <div className="carte space-y-3">
      <p>Question {n+1}/10</p><progress className="w-full accent-rose" value={n+1} max={10}/>
      <h2 className="text-xl">{q.text}</h2>
      {q.options.map(o => <button key={o.id} aria-pressed={rep[q.id] === o.id} onClick={() => setRep({...rep,[q.id]:o.id})}
        className={'block w-full rounded-xl p-3 text-left cursor-pointer '+(rep[q.id] === o.id ? 'bg-rose text-white' : 'bg-peche')}>{o.text}</button>)}
      <div className="flex justify-between"><button className="btn" disabled={!n} onClick={() => setN(n-1)}>Précédent</button>
        <button className="btn" disabled={!rep[q.id]} onClick={() => setN(n+1)}>{n === 9 ? 'Terminer' : 'Suivant'}</button></div></div>
    : <div className="carte space-y-3"><p>Envoyer tes 10 réponses ? Tu ne pourras plus les modifier.</p>
      <button className="btn mr-3" disabled={envoi} onClick={envoyer}>Oui, envoyer</button>
      <button className="underline" onClick={() => setN(9)}>Revoir</button></div>}
    <p role="alert" className="text-rose">{msg}</p>
  </div>
}

function Classement({id}) {
  const {data:c,err} = useApi(`challenges/${id}/`)
  if (!c) return <Etat err={err}/>
  const token = lire('token'+id)
  return <div className="mx-auto max-w-xl space-y-3">
    <h1 className="text-3xl break-words">{c.title}</h1><p>Créé par {c.creator}. Participantes : {c.total}</p>
    {!c.total && <p>Personne n’a encore joué. Sois la première !</p>}
    <ol className="space-y-2">{c.classement.map(x => { const rang = c.classement.findIndex(y => y.score === x.score)+1
      return <li key={x.name} className={'carte flex gap-3 '+(rang === 1 ? '!bg-menthe text-xl' : '')}><span>{rang === 1 ? '👑' : rang+'.'}</span><span className="flex-1">{x.name}</span><b>{x.score}/10</b></li> })}</ol>
    <a className="btn" href={'#/jouer/'+id}>Jouer</a>
    {token && <a className="ml-4 underline" href={`#/details/${id}/${token}`}>Voir les réponses</a>}
  </div>
}

function Details({id,token}) {
  const {data,err} = useApi(`challenges/${id}/details/`,{'X-Token':token})
  if (!data) return <Etat err={err}/>
  return <div className="mx-auto max-w-xl space-y-3">
    <h1 className="text-3xl">Réponses des participantes</h1>
    <p className="carte !bg-peche">Espace créatrice : garde l’adresse de cette page en favori et ne la partage pas.</p>
    <p><a className="underline" href={'#/classement/'+id}>Voir le classement</a></p>
    {!data.length && <p>Pas encore de participation.</p>}
    {data.map(p => <details key={p.name} className="carte"><summary className="cursor-pointer">{p.name} : {p.score}/10</summary>
      {p.answers.map((a,i) => <div key={i} className={'mt-2 rounded-xl p-3 '+(a.ok ? 'bg-menthe' : 'bg-peche')}>
        <b>{a.question}</b><p>Sa réponse : {a.choix} {a.ok ? '✅' : '❌'}</p><p>Bonne réponse : {a.bonne}</p></div>)}
    </details>)}
  </div>
}

function Liste({accueil}) {
  const {data,err} = useApi('challenges/')
  return <>
    {accueil && <section className="py-10 text-center"><h1 className="text-5xl">Who knows me best?</h1>
      <p className="my-4 text-lg">Crée 10 questions sur toi et découvre quelle amie te connaît le mieux.</p>
      <a className="btn" href="#/creer">Créer mon quiz</a></section>}
    <h2 className="my-4 text-2xl">{accueil ? 'Les derniers quiz' : 'Tous les quiz'}</h2>
    {!data ? <Etat err={err}/> : !data.length ? <p>Aucun quiz pour le moment. <a className="underline" href="#/creer">Créer le premier</a></p> :
    <div className="grid gap-4 sm:grid-cols-2">{data.slice(0,accueil ? 4 : undefined).map(c => <article key={c.id} className="carte">
      <h3 className="text-xl break-words">{c.title}</h3><p className="mb-4">{c.creator}. Participantes : {c.total}</p>
      <a className="btn" href={'#/jouer/'+c.id}>Jouer</a><a className="ml-4 underline" href={'#/classement/'+c.id}>Classement</a></article>)}</div>}
  </>
}

export default function App() {
  const [route,setRoute] = useState(location.hash)
  useEffect(() => { const f = () => { setRoute(location.hash); scrollTo(0,0) }; addEventListener('hashchange',f); return () => removeEventListener('hashchange',f) },[])
  const [,page,id,token] = route.split('/')
  const vue = page === 'creer' ? <Creer/> : page === 'jouer' ? <Jouer id={id}/> : page === 'classement' ? <Classement id={id}/>
    : page === 'details' ? <Details id={id} token={token}/> : <Liste accueil={page !== 'quiz'}/>
  return <div className="mx-auto max-w-4xl p-4">
    <nav className="mb-6 flex gap-4"><a href="#/" className="mr-auto text-xl text-rose">PROMO PLAY</a><a href="#/quiz">Les quiz</a><a href="#/creer">Créer</a></nav>
    <div key={route}>{vue}</div></div>
}
