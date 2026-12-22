export const n = (v:number, d=0) => v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})
export const money = (v:number) => n(v, v%1?2:0)
const M=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"]
export const dmy = (s:string) => { const [y,m,d]=s.split("-").map(Number); return `${d} ${M[m-1]} ${y}` }
