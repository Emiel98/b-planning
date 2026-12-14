import {recordSystemError} from './system-status.js';

// Let independent jobs finish, but report a failed invocation to the platform.
// Do not retry jobs here: mail and notification side effects may already have occurred.
export async function runBackgroundJobs(env,jobs){
 const results=await Promise.all(jobs.map(async([source,run])=>{
  try{await run();return true;}
  catch(error){await recordSystemError(env,source,'JOB_FAILED',undefined,error);return false;}
 }));
 if(results.some(ok=>!ok))throw new Error('BACKGROUND_JOB_FAILED');
}
