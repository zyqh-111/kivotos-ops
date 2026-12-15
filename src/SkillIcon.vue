<script setup lang="ts">
import {Hexagon} from 'lucide-vue-next'
import {image,typeColors} from './student-data'
defineProps<{icon?:string;bullet?:string}>()
</script>
<template>
  <span class="skill-icon" :style="{'--skill-color':typeColors[bullet??'']??'#607580'}">
    <img v-if="icon && image(`skill/${icon}.webp`)" :src="image(`skill/${icon}.webp`)" alt="">
    <Hexagon v-else :size="28" aria-hidden="true"/>
  </span>
</template>
