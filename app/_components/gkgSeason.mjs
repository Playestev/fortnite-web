const mx=new Intl.DateTimeFormat("en-US",{month:"numeric",day:"numeric",timeZone:"America/Ciudad_Juarez"});
export function gkgSeasonAt(now=new Date()){
  const parts=mx.formatToParts(now),part=key=>Number(parts.find(p=>p.type===key)?.value),month=part("month"),day=part("day");
  if(month===12&&day===31||month===1&&day<=7)return "newyear";
  return month===11?"november":month===12?"christmas":"default";
}
