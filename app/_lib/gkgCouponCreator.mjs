import {UUID} from "./gkgCouponRules.mjs";

const isStaffRole=role=>typeof role==="string"&&["admin","creator","creador"].includes(role.trim().toLowerCase());

// Run only with the user returned by the server's Auth check. A public
// profile badge or user_metadata can never authorize issuing a coupon.
export async function couponCreatorAccess(user,configuredIds,checkDatabase){
  if(!UUID.test(user?.id??""))return "manager";
  const ids=String(configuredIds??"").toLowerCase().split(/[\s,]+/).filter(id=>UUID.test(id));
  const app=user.app_metadata??{};
  const roles=[app.account_role,app.role,app.user_role,app.profile_role,...(Array.isArray(app.roles)?app.roles:[])];
  if(ids.includes(user.id.toLowerCase())||roles.some(isStaffRole))return "ok";
  const {data,error}=await checkDatabase(user.id);
  if(error)return ["PGRST202","42883"].includes(error.code)?"creator_setup":"unavailable";
  if(data==="ok")return "ok";
  return data==="verify"?"creator_verify":"manager";
}
