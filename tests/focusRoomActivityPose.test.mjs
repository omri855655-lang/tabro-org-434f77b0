import assert from 'node:assert/strict';
import test from 'node:test';
import {studyPose} from '../src/lib/focusActivityPose.ts';

test('seated activities have distinct silhouettes and freeze with reduced motion or a paused session',()=>{
  const actions=['book','notebook','computer'];
  assert.equal(new Set(actions.map(action=>studyPose(action,0,false).head)).size,3);
  for(const action of actions){
    assert.deepEqual(studyPose(action,1,false),studyPose(action,7,false));
    assert.notDeepEqual(studyPose(action,1,true),studyPose(action,7,true));
  }
  const pose=studyPose('computer',.5,true);
  assert.ok(Math.abs((pose.left+pose.right)/2+1.63)<1e-8);
});
