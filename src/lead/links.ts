// Only map a bulletin when its text identifies a concrete department.
export function noticeLink(title:string):[string,string,string?]|undefined{
 if(/competition review|open access pledge|fair competition/i.test(title))return ['Fair play','awards','reviews']
 if(/industry awards/i.test(title))return ['View awards','awards','results']
 if(/deployment agreement|agreement ended with/i.test(title))return ['Review agreement','awards','deals']
 if(/launch watch|launch radar|field now has/i.test(title))return ['View launches','race','launches']
 if(/under its own brand|acquired the lab/i.test(title))return ['Owned brands','race','group']
 if(/blind poll|poll results/i.test(title))return ['Lab wire','social','rivals']
 if(/Frontier projects|maintenance\. Capacity returns/i.test(title))return ['Project status','projects']
 if(/power circuit|grid out|blackout|emergency capacity/i.test(title))return ['Check power','council']
 if(/enterprise SLA|service failures/i.test(title))return ['Review contracts','enterprise']
 if(/cash reserve|low cash/i.test(title))return ['Check cash','finance']
}
