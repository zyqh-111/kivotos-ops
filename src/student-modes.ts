import type { Student } from './student-data'

export const modeGroups = [[10098,10099],[10143,10144]]
export const modesOf = (id:number) => modeGroups.find(group=>group.includes(id))
export const studentKey = (id:number) => modesOf(id)?.[0] ?? id
export const buildKey = (id:number) => modesOf(id) ? `student-build-${studentKey(id)}:shared` : `student-build-${id}`

// The two records store the same training slots under different skill names and bond IDs.
export function shareSlots(build:Record<string,number>,student:Student,students:Student[]) {
  const partnerId=modesOf(student.Id)?.find(id=>id!==student.Id)
  if(!partnerId) return build
  const partner=students.find(s=>s.Id===partnerId)
  if(!partner) return build
  const mirror=(from:string,to:string)=>{
    const value=build[from] ?? build[to]
    if(value!==undefined) build[from]=build[to]=value
  }
  mirror(`bond:${student.Id}`,`bond:${partnerId}`)
  for(const [key,skill] of Object.entries(student.Skills)) {
    const other=partner.Skills[key]?.Name
    if(skill.Name && other) mirror(`skill:${skill.Name}`,`skill:${other}`)
  }
  return build
}

export function readTraining(student:Student,students:Student[]) {
  const key=buildKey(student.Id)
  const saved=localStorage.getItem(key)
  if(saved!==null) return JSON.parse(saved)
  // Legacy entries have no timestamps. Leave both intact as backups.
  const group=modesOf(student.Id)
  if(group) for(const id of [student.Id,...group.filter(n=>n!==student.Id)]) {
    const raw=localStorage.getItem(`student-build-${id}`)
    const source=students.find(s=>s.Id===id)
    if(raw && source) {
      const merged=shareSlots(JSON.parse(raw),source,students)
      try { localStorage.setItem(key,JSON.stringify(merged)) } catch {}
      return merged
    }
  }
  return null
}
