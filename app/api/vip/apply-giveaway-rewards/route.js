import { NextResponse } from "next/server";

// Older profile builds must not grant VIP rewards from a draw after cutover.
// Regular VIP membership administration is handled by its separate controls.
export function POST(){return NextResponse.json({error:"Los sorteos ya no activan membresías VIP."},{status:410});}
