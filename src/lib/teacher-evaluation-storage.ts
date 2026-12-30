import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { validateTeacherEvaluation, type TeacherEvaluation } from '@/lib/teacher-evaluation';

export const teacherEvaluationStorageKey='private:teacher-evaluation:2026:v1';
function encryptionKey(secret:string){
  if(!secret)throw new Error('평가 자료 저장 설정을 확인해 주세요.');
  return Buffer.from(hkdfSync('sha256',secret,'social-private-assessments','teacher-evaluation-v1',32));
}
export function encryptTeacherEvaluation(data:TeacherEvaluation,secret:string){
  validateTeacherEvaluation(data);
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',encryptionKey(secret),iv);
  cipher.setAAD(Buffer.from(teacherEvaluationStorageKey));
  const body=Buffer.concat([cipher.update(JSON.stringify(data),'utf8'),cipher.final()]);
  return JSON.stringify({version:1,iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),body:body.toString('base64')});
}
export function decryptTeacherEvaluation(value:string,secret:string){
  const packet=JSON.parse(value);
  if(packet.version!==1)throw new Error('평가 자료 버전을 확인해 주세요.');
  const decipher=createDecipheriv('aes-256-gcm',encryptionKey(secret),Buffer.from(packet.iv,'base64'));
  decipher.setAAD(Buffer.from(teacherEvaluationStorageKey));decipher.setAuthTag(Buffer.from(packet.tag,'base64'));
  return validateTeacherEvaluation(JSON.parse(Buffer.concat([decipher.update(Buffer.from(packet.body,'base64')),decipher.final()]).toString('utf8')) as TeacherEvaluation);
}
