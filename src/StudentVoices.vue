<script setup lang="ts">
import {ref,computed,onBeforeUnmount} from 'vue'
import {Volume2,Play,Pause} from 'lucide-vue-next'

type Clip={Group:string;AudioClip:string;Transcription?:string}
type Groups=Record<string,Clip[]>
const catalogs=import.meta.glob<Groups>('../data/generated-voices/*.json',{import:'default'})
const props=defineProps<{id:number;labels:Record<string,string>;groups:Record<string,string>}>()
const clips=ref<Groups>({})
const group=ref('')
const current=ref('')
const message=ref('')
const loading=ref(false)
const categories=computed(()=>Object.keys(clips.value).filter(k=>clips.value[k].length))
let audio:HTMLAudioElement|undefined
function stop(){
  audio?.pause()
  audio=undefined
  current.value=''
  message.value=''
}
onBeforeUnmount(stop)
async function toggle(event:Event){
  if(!(event.target as HTMLDetailsElement).open) return stop()
  if(group.value || loading.value) return
  loading.value=true
  try {
    const load=catalogs[`../data/generated-voices/${props.id}.json`]
    clips.value=load ? await load() : {}
    group.value=categories.value[0]??''
    if(!group.value) message.value='暂无语音'
  }catch{
    message.value='目录加载失败，重新展开可重试'
  }finally{loading.value=false}
}
function title(clip:Clip,index:number){
  const match=clip.Group.match(/^(.*?)(\d+)$/)
  const label=props.labels[clip.Group]??props.labels[match?.[1]??'']
  return label?.replace('{0}',match?.[2]??'') || `${props.groups[group.value]} ${index+1}`
}
async function play(clip:Clip){
  const same=current.value===clip.AudioClip
  stop()
  if(same) return
  const player=new Audio(`https://r2.schaledb.com/voice/${clip.AudioClip}`)
  audio=player
  current.value=clip.AudioClip
  player.onended=()=>{if(audio===player) stop()}
  try {await player.play()} catch {
    if(audio===player) {
      stop()
      message.value='语音播放失败，请检查网络后重试'
    }
  }
}
</script>
<template>
  <details class="stat-info voices" @toggle="toggle">
    <summary><Volume2 :size="18"/>学生语音</summary>
    <div class="categories">
      <button v-for="k in categories" :key="k" class="action" :aria-pressed="group===k" @click="stop();group=k">{{ groups[k]??k }}</button>
    </div>
    <output v-if="loading || message">{{ loading?'加载中…':message }}</output>
    <div class="voice-list">
      <button v-for="(clip,i) in clips[group]" :key="i" :aria-pressed="current===clip.AudioClip" @click="play(clip)">
        <component :is="current===clip.AudioClip?Pause:Play" :size="16"/>
        <span><b>{{ title(clip,i) }}</b>{{ clip.Transcription }}</span>
      </button>
    </div>
  </details>
</template>
<style scoped>
.categories { display:flex; gap:6px; flex-wrap:wrap; margin:6px 0; }
.voice-list { max-height:340px; overflow:auto; overscroll-behavior:contain; }
.voice-list button { display:flex; text-align:left; gap:12px; align-items:center; width:100%; padding:9px; color:#23475d; background:transparent; border:0; border-bottom:1px solid #c9e1ee; cursor:pointer; box-shadow:none; }
.voice-list svg { flex:none; color:#0879a2; }
.voice-list b { display:block; }
.voices button[aria-pressed=true],.voice-list button:hover { background:#d7f0fc; }
</style>
