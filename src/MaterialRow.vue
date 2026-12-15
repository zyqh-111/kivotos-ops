<script setup lang="ts">
import { computed } from 'vue'
import data from '../data/cn/items.min.json'
const props = defineProps<{ id:string|number; amount?:number }>()
const items:Record<string,{Name:string; Icon:string}> = data
const icons = import.meta.glob<string>('../images/item/icon/*.webp',{eager:true,import:'default'})
const item = computed(()=>items[props.id])
const icon = computed(()=>icons[`../images/item/icon/${item.value?.Icon}.webp`])
</script>

<template>
  <div class="material-row">
    <img v-if="icon" :src="icon" alt="" loading="lazy">
    <span>{{ item?.Name ?? `材料 ${id}` }}</span>
    <b>× {{ amount?.toLocaleString() ?? '—' }}</b>
  </div>
</template>

<style scoped>
.material-row { display:grid; grid-template-columns:36px 1fr auto; align-items:center; gap:8px; min-height:40px; color:#294962; font-size:14px; }
img { width:36px; height:36px; object-fit:contain; }
span { grid-column:2; overflow-wrap:anywhere; }
b { font-variant-numeric:tabular-nums; color:#175983; }
</style>
