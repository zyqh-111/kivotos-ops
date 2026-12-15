<script setup lang="ts">
import { ref,onUnmounted } from 'vue'
import { Heart, Minus, Plus, ChevronDown } from 'lucide-vue-next'
const props=withDefaults(defineProps<{
  label:string; value:number; min?:number; max:number; prefix?:string; bounds?:boolean; disabled?:boolean; bond?:boolean
}>(), { min:1, prefix:'' })
const emit=defineEmits<{change:[value:number]}>()
const menu=ref(false)
function commit(input:HTMLInputElement) {
  const raw=input.value.trim()
  if(/^-?\d+$/.test(raw)) {
    const n=Math.max(props.min,Math.min(props.max,Number(raw)))
    if(n!==props.value) emit('change',n)
    input.value=String(n)
  } else input.value=String(props.value)
}
let timer:number|undefined
let repeated=false
function stop() { window.clearTimeout(timer) }
function hold(e:PointerEvent,step:number) {
  if(e.button!==0) return
  stop()
  repeated=false
  const button=e.currentTarget as HTMLButtonElement
  button.setPointerCapture(e.pointerId)
  function repeat(){
    if(button.disabled || !button.hasPointerCapture(e.pointerId)) return
    repeated=true
    emit('change',props.value+step)
    timer=window.setTimeout(repeat,95)
  }
  timer=window.setTimeout(repeat,350)
}
function click(e:MouseEvent,step:number){
  if(!repeated || !e.detail) emit('change',props.value+step)
  repeated=false
}
onUnmounted(stop)
</script>

<template>
  <div class="stepper" :class="{'bond-control':bond}" role="group" :aria-label="label"
    @lostpointercapture="stop" @pointercancel="stop" @pointerup="stop" @keydown.esc="menu=false"
    @focusout="!($event.currentTarget as HTMLElement).contains($event.relatedTarget as Node) && (menu=false)">
    <button v-if="bounds" :disabled="disabled || value<=min" @click="$emit('change',min)">min</button>
    <button :aria-label="'降低'+label" :disabled="disabled || value<=min" @pointerdown="hold($event,-1)" @click="click($event,-1)"><Minus :size="15"/></button>
    <span class="level-field">
      <Heart v-if="bond" :size="48" :stroke-width="1.4" fill="#ffd5e5"/>
      {{ prefix }}<input inputmode="numeric" :aria-label="label" :value="value" :disabled="disabled"
        :style="{width:Math.max(2,String(max).length)+'ch'}"
        @focus="($event.target as HTMLInputElement).select()" @click="($event.target as HTMLInputElement).select()"
        @blur="commit($event.target as HTMLInputElement)" @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
        @keydown.esc="($event.target as HTMLInputElement).value=String(value);($event.target as HTMLInputElement).blur()">
    </span>
    <button :aria-label="'提高'+label" :disabled="disabled || value>=max" @pointerdown="hold($event,1)" @click="click($event,1)"><Plus :size="15"/></button>
    <button v-if="bounds" :disabled="disabled || value>=max" @click="$emit('change',max)">max</button>
    <button v-if="bond" class="quick-toggle" :aria-expanded="menu" title="快捷等级" @click="menu=!menu"><ChevronDown :size="15"/></button>
    <span v-if="menu" class="quick-levels">
      <button v-for="n in [1,20,50,100].filter(n=>n>=min&&n<=max)" :key="n" @click="menu=false;emit('change',n)">{{ n }}</button>
    </span>
  </div>
</template>
