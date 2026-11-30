type StudyAction = 'computer'|'notebook'|'book';

// Seconds are local animation time. Only the chosen activity is sent via presence.
export function studyPose(action:StudyAction,seconds:number,animate:boolean) {
  const t=animate?seconds:0;
  if(action==='computer'){
    const tap=Math.sin(t*11)*.095;
    return {left:-1.63+tap,right:-1.63-tap,head:.08,turn:0};
  }
  if(action==='notebook'){
    return {left:-1.72,right:-1.87+Math.sin(t*7)*.13,head:.24,turn:.07+Math.sin(t*1.6)*.025};
  }
  const turn=animate?Math.max(0,Math.sin(t*.9))**12:0;
  return {left:-1.83,right:-1.85-.24*turn,head:.19,turn:Math.sin(t*1.3)*.065};
}
