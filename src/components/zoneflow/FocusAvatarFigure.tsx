import { AVATAR_HAIR, AVATAR_PANTS, AVATAR_SHIRTS, AVATAR_SKINS, avatarHex, decodeAvatar } from '@/lib/focusAvatar';

// The profile portrait and the accessible room map share the same wardrobe.
export function FocusAvatarFigure({style, seated = false}: {style:number; seated?:boolean}) {
  const d=decodeAvatar(style);
  const skin=avatarHex(AVATAR_SKINS[d.skin]), hair=avatarHex(AVATAR_HAIR[d.hair]);
  const pants=avatarHex(AVATAR_PANTS[d.pants]), shirt=avatarHex(AVATAR_SHIRTS[d.shirt]);
  return <g>
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
      <path className={side===1?'focus-world-leg-right':'focus-world-leg-left'} d={seated?'M7-18H24L30-1 19 8H6L15-3Z':'M5-20H24L22 3H7Z'} fill={pants}/>
      <path d={seated?'M18 4H30L34 10H17Z':'M6 0H23L26 7H6Z'} fill="#dad7c9"/>
    </g>)}
    <path d="M-28-53Q-18-62 0-62Q20-62 28-53L25-16Q5-8-25-16Z" fill={shirt}/>
    <path d="M-12-58Q0-46 12-58M8-43H20V-35Q14-29 8-35Z" fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth="2"/>
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
      <path className={side===1?'focus-world-arm-right':'focus-world-arm-left'} d={seated?'M27-46Q30-28 17-29':'M27-47Q35-34 31-23'} fill="none" stroke={skin} strokeWidth="11" strokeLinecap="round"/>
      <path d="M22-55Q33-53 33-42L23-39Z" fill={shirt}/>
    </g>)}
    {d.cut===1&&<path d="M-34-88Q-36-122 0-123Q40-120 35-84L37-56Q18-46 0-59Q-23-47-36-58Z" fill={hair}/>}
    <ellipse cy="-83" rx="33" ry="36" fill={skin}/>
    <ellipse cx="-32" cy="-79" rx="6" ry="9" fill={skin}/><ellipse cx="32" cy="-79" rx="6" ry="9" fill={skin}/>
    {d.cut!==2&&<path d={d.cut===1?'M-34-78Q-42-118-10-124Q39-134 35-83L29-65 24-100Q7-89-7-100Q-17-93-27-97Z':'M-32-88Q-40-121-6-124Q33-131 35-89L22-102Q7-94-1-102Q-13-95-23-100Z'} fill={hair}/>}
    <g className="focus-world-eyes">{[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}><path d="M6-90Q12-94 18-90" stroke={hair} strokeWidth="2.7" strokeLinecap="round" fill="none"/><ellipse cx="12" cy="-82" rx="4.6" ry="6" fill="#342c29"/><circle cx="10.5" cy="-84" r="1.5" fill="#fff7e9"/></g>)}</g>
    <path d="M-6-65Q0-60 6-65" stroke="#97614f" strokeWidth="2" fill="none" strokeLinecap="round"/>
    {d.accessory===1&&<g stroke="#403f42" strokeWidth="3" fill="none"><rect x="-24" y="-90" width="22" height="16" rx="6"/><rect x="2" y="-90" width="22" height="16" rx="6"/><path d="M-2-85H2"/></g>}
    {d.accessory===0&&<g fill="none" stroke="#405858"><path d="M-34-86Q-33-128 0-128Q33-128 34-86" strokeWidth="4"/><path d="M-34-88V-76M34-88V-76" strokeWidth="9" strokeLinecap="round"/></g>}
  </g>;
}
