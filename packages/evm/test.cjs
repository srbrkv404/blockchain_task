const {test,before,after} = require("node:test");
const assert = require("node:assert/strict");
let server,c,teacher,other;
before(async()=>{({server,contract:c,teacher,other}=await require("./chain.cjs")(0))});
after(async()=>{await server?.close()});
const write = async (...args)=>(await c.mark(...args)).wait();
const status = async (id,s)=>(await c.getLesson(id))[s-1];
test("teacher and initial state",async()=>{
  assert.equal(await c.teacher(),teacher.address);
  assert.deepEqual(Array.from(await c.getLesson(1)),Array(12).fill(0n));
});
test("mark present",async()=>{
  await write(2,1,true);
  assert.equal(await status(2,1),1n);
});
test("absent is distinct from unmarked; lessons are independent",async()=>{
  await write(3,12,false);
  assert.equal(await status(3,12),2n);
  assert.equal(await status(3,11),0n);
  assert.equal(await status(4,12),0n);
});
test("AttendanceChanged includes old/new values and author",async()=>{
  await write(5,3,false);
  const receipt=await write(5,3,true);
  assert.equal(receipt.logs.length,1);
  const log=c.interface.parseLog(receipt.logs[0]);
  assert.equal(log.name,"AttendanceChanged");
  assert.deepEqual(Array.from(log.args),[5n,3n,2n,1n,teacher.address]);
  assert.equal(await status(5,3),1n);
});
test("only teacher",async()=>{
  await assert.rejects(c.connect(other).mark.staticCall(6,1,true),/Teacher only/);
  assert.equal(await status(6,1),0n);
});
test("duplicate rejected",async()=>{
  await write(7,4,true);
  await assert.rejects(c.mark.staticCall(7,4,true),/Already marked/);
});
test("zero lesson rejected on read and write",async()=>{
  await assert.rejects(c.getLesson(0),/Invalid lesson/);
  await assert.rejects(c.mark.staticCall(0,1,false),/Invalid lesson/);
});
test("student out of range",async()=>{
  for(const id of [0,13]) await assert.rejects(c.mark.staticCall(8,id,true),/Invalid student/);
});
