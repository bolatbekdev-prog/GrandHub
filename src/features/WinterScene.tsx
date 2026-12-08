import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
export function WinterScene(){
 const ref=useRef<HTMLDivElement>(null),reduce=useReducedMotion();
 const {scrollYProgress}=useScroll({target:ref,offset:['start end','end start']});
 const y=useTransform(scrollYProgress,[0,1],[32,-45]);
 const rotate=useTransform(scrollYProgress,[0,1],[-6,6]);
 return <div className="winter-scene" ref={ref}>
  <div className="aurora" aria-hidden="true"/>
  <motion.img className="earth-art" src="/assets/winter-globe.png" alt="Oltin orbita va qor zarralari bilan o‘ralgan shisha Yer globusi" width="1536" height="1024" style={reduce?{}:{y,rotate}} fetchPriority="high"/>
  <motion.div className="glass-orbit glass-orbit-one" aria-hidden="true" style={reduce?{}:{y}}><span>✦</span></motion.div>
  <div className="glass-orbit glass-orbit-two" aria-hidden="true">❄</div>
  <div className="floating float-top"><span className="mini-icon">✧</span><div><strong>Yangi yil. Yangi ufqlar.</strong><small>Orzularingizga bir qadam yaqin</small></div></div>
  <div className="floating float-bottom"><span className="check">↗</span><div><strong>Bilim bilan chegarasiz</strong><small>Keyingi manzilingiz — dunyo</small></div></div>
  <div className="snow-dust" aria-hidden="true">{Array.from({length:14},(_,i)=><i key={i} style={{left:`${(i*29)%100}%`,top:`${(i*17)%90}%`,animationDelay:`-${i*.8}s`}}/>)}</div>
 </div>;
}
