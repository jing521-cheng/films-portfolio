/* Resolve a burst once: 3/4 taps are tsundere, 5 taps immediately take priority. */
(()=>{
 'use strict';
 window.createMascotTapSequence=({enabled=()=>true,onReact=()=>{},onResolve=()=>{},gap=310})=>{
  let count=0,last=0,timer=null;
  const reset=()=>{clearTimeout(timer);timer=null;count=0;last=0;};
  return {
   get count(){return count;},reset,
   tap(){
    if(!enabled()){reset();return 0;}
    const now=performance.now();if(now-last>gap)reset();last=now;count++;clearTimeout(timer);const current=count;onReact(current);
    if(current>=5){reset();onResolve('angry',5);return 5;}
    timer=setTimeout(()=>{const total=count;reset();if(enabled())onResolve(total>=3?'tsundere':'happy',total);},gap);
    return current;
   }
  };
 };
})();
