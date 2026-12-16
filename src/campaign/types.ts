export const modes=['career','sandbox','challenge','endless'] as const
export type GameMode=typeof modes[number]
export type Campaign={
 mode:GameMode; start:number; stage:number; scenario:number; result:'active'|'won'|'lost'; streak:number
 importedUntil:number; unlimited:boolean; unlocked:boolean; tutorial:boolean; startCash:number
 history:{day:number;revenue:number;profit:number;cash:number;users:number;uptime:number}[]
}
