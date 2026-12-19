import {AnimationMixer, LoopOnce, LoopRepeat} from 'three';

// One controller per independently animated character. Call update once per frame.
export function createController(root, clips, {names={}, initial='Idle', fade=0.15}={}) {
  const mixer=new AnimationMixer(root);
  const actions=new Map();
  for (const clip of clips) {
    if (actions.has(clip.name)) throw new Error('Duplicate clip '+clip.name);
    actions.set(clip.name, mixer.clipAction(clip));
  }
  function lookup(role) {
    const a=actions.get(names[role] ?? role);
    if (!a) throw new Error('Missing clip for '+role);
    return a;
  }
  let current, state, resume=initial, locked=false;
  function play(role, once=false) {
    const next=lookup(role);
    if (current===next && state===role && locked===once && !once) return;
    const old=current;
    current=next;
    state=role;
    locked=once;
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
    next.setLoop(once?LoopOnce:LoopRepeat,once?1:Infinity);
    next.clampWhenFinished=once;
    next.play();
    if (old && old!==next) {
      const time=Math.min(fade, next.getClip().duration/3, old.getClip().duration/3);
      if (time>0) next.crossFadeFrom(old,time,false);
      else old.stop();
    }
  }
  function finished(e) {
    if (e.action===current && locked) play(resume);
  }
  mixer.addEventListener('finished',finished);
  play(initial);
  return {
    get state(){return state;},
    setLoop(role){lookup(role);resume=role;if (!locked) play(role);},
    once(role){if (locked) return false;play(role,true);return true;},
    update(seconds){if (Number.isFinite(seconds) && seconds>0) mixer.update(seconds);},
    dispose(){mixer.removeEventListener('finished',finished);mixer.stopAllAction();mixer.uncacheRoot(root);}
  };
}
