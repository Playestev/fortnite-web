import {creatorPrograms} from "../../_lib/gkgCreatorProgramsHandlers.mjs";
import {confirmCreatorPassword,nonnegativePage,problem,result,shopActor,shopDatabase,ShopProblem} from "../../_lib/gkgCouponServer";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const programs=creatorPrograms({shopDatabase,shopActor,confirmCreatorPassword,nonnegativePage,result,problem,ShopProblem,
  supabaseUrl:process.env.NEXT_PUBLIC_SUPABASE_URL});

export async function GET(request){return programs.GET(request);}
export async function POST(request){return programs.POST(request);}
