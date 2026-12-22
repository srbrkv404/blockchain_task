"use client";
import {useState,useEffect} from "react";
import Link from "next/link";
import {useConnection,useConnect,useDisconnect,useSwitchChain} from "wagmi";
import {useScaffoldReadContract,useScaffoldWriteContract} from "~~/hooks/scaffold-eth";
import deployed from "~~/contracts/deployedContracts";

const labels=["Без отметки","Был","Не был"];
const short=(s:string)=>s.slice(0,6)+"…"+s.slice(-4);
const number=(n:number)=>String(n).padStart(2,"0");
const contractName="Attendance";
export default function Journal({edit}:{edit:boolean}){
 const [lesson,setLesson]=useState("1");
 const [student,setStudent]=useState(1);
 const [choice,choose]=useState(1);
 const [notice,setNotice]=useState("");
 const [pending,setPending]=useState(false);
 const [hash,setHash]=useState("");
 const {address,chainId}=useConnection();
 const connect=useConnect(), disconnect=useDisconnect(), sw=useSwitchChain();
 const id=Number(lesson);
 const valid=Number.isInteger(id)&&id>0&&id<=4294967295;
 const {data:teacher}=useScaffoldReadContract({contractName,functionName:"teacher"});
 const {data,error,refetch}=useScaffoldReadContract({contractName,functionName:"getLesson",args:[valid?id:1],query:{enabled:valid}});
 const {writeContractAsync}=useScaffoldWriteContract({contractName});
 const roster=valid?data:undefined;
 const isTeacher=address&&teacher&&address.toLowerCase()===teacher.toLowerCase();
 const wrong=address&&chainId!==31337;
 const blocked=!isTeacher||wrong||!roster||pending||roster[student-1]===choice;
 useEffect(()=>{
   const q=new URLSearchParams(location.search);
   setLesson(q.get("lesson")||"1");
   const s=Number(q.get("student"));
   if(Number.isInteger(s)&&s>=1&&s<=12)setStudent(s);
   const sent=()=>setNotice("Ждём подтверждения сети…");
   window.addEventListener("attendance:sent",sent);
   return ()=>window.removeEventListener("attendance:sent",sent);
 },[]);
 function reset(){setNotice("");setHash("")}
 async function wallet(){
  reset();
  try{
   if(wrong)await sw.mutateAsync({chainId:31337});
   else if(address)disconnect.mutate();
   else await connect.mutateAsync({connector:connect.connectors[0]});
  }catch{setNotice("Проверьте MetaMask и подключение к сети 31337.")}
 }
 async function save(){
  if(blocked)return;
  reset();setPending(true);setNotice("Подтвердите операцию в MetaMask…");
  try{
   const tx=await writeContractAsync({functionName:"mark",args:[id,student,choice===1]});
   if(!tx)throw Error();
   setHash(tx);setNotice("Запись подтверждена");
   await refetch();
  }catch(e){
   setNotice(/reject|denied/i.test(String(e))?"Подпись отклонена. Запись не изменена.":"Нет подтверждения. Проверьте сеть и обновите журнал.");
  }finally{setPending(false)}
 }
 const url="?lesson="+encodeURIComponent(lesson);
 return <main>
 <header><strong><i>✓</i> Перекличка</strong><button className="wallet" disabled={pending} onClick={wallet}
 title={address&&!wrong?"Отключить кошелёк":""}>{wrong?"Сменить сеть":address?(isTeacher?"Преподаватель":"Читатель")+" · "+short(address):"Подключить MetaMask"}</button></header>
 <section><div><small>ОСНОВЫ ТЕХНОЛОГИИ БЛОКЧЕЙН</small><h1>{edit?"Отметка посещения":"Журнал группы"}</h1></div>
 <label>Занятие № <input type="number" min="1" max="4294967295" value={lesson} disabled={pending} onChange={e=>{reset();setLesson(e.target.value)}}/></label></section>
 <nav><Link className={!edit?"active":""} href={"/"+url}>Журнал</Link><Link className={edit?"active":""} href={"/mark"+url}>Отметить</Link><span>12 студентов</span></nav>
 {!valid?<p>Введите номер занятия от 1 до 4 294 967 295.</p>:error?<p>Не удалось прочитать журнал. Проверьте локальную сеть.</p>:!roster?<p>Читаем данные контракта…</p>:edit?
 <article><div><label>Студент<select disabled={pending} value={student} onChange={e=>{reset();setStudent(+e.target.value)}}>
 {roster.map((_,i)=><option value={i+1} key={i}>Студент № {number(i+1)}</option>)}</select></label>
 <p>Сейчас в журнале <b className={"s"+roster[student-1]}>{labels[roster[student-1]]}</b></p></div>
 <div>Новая отметка<div className="choices">{[1,2].map(n=><button key={n} disabled={pending} aria-pressed={choice===n} onClick={()=>{reset();choose(n)}}>{labels[n]}</button>)}</div>
 <button className="primary" onClick={save} disabled={!!blocked}>{pending?"Отправка…":!address?"Подключите кошелёк":wrong?"Смените сеть":!isTeacher?"Только для преподавателя":roster[student-1]===choice?"Уже отмечено":"Сохранить отметку"}</button></div></article>:
 <><div className="totals">{[1,2,0].map(n=><div key={n}>{["Без отметки","Были","Не были"][n]} <strong>{roster.filter(x=>x===n).length}</strong></div>)}</div>
 <div className="grid">{roster.map((v,i)=><Link key={i} href={"/mark"+url+"&student="+(i+1)}>№ {number(i+1)}<b className={"s"+v}>{labels[v]}</b></Link>)}</div></>}
 {notice&&<aside role="status" className={hash?"ok":pending?"":"fail"}>{notice} {hash&&<><code title={hash}>{short(hash)}</code><Link href={"/"+url}>В журнал →</Link></>}</aside>}
 <footer>● Локальная сеть · 31337 <span>Контракт {short(deployed[31337].Attendance.address)}</span></footer>
 </main>
}
