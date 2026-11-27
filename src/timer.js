export class Countdown {
 constructor(seconds=60,now=()=>Date.now()){this.now=now;this.duration=seconds;this.left=seconds*1000;this.deadline=null;}
 remaining(){return Math.max(0,this.deadline===null?this.left:this.deadline-this.now());}
 get running(){return this.deadline!==null&&this.remaining()>0;}
 get seconds(){return Math.ceil(this.remaining()/1000);}
 start(){if(this.remaining()<=0)this.left=this.duration*1000;else this.left=this.remaining();this.deadline=this.now()+this.left;}
 pause(){this.left=this.remaining();this.deadline=null;}
 reset(start=false){this.left=this.duration*1000;this.deadline=start?this.now()+this.left:null;}
 setDuration(seconds){if(!Number.isInteger(seconds)||seconds<5||seconds>600)throw Error('Choose 5–600 seconds.');this.duration=seconds;this.reset();}
}
