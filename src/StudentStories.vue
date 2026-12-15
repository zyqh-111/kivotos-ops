<script setup lang="ts">
import { computed, ref } from 'vue'
import { Music } from 'lucide-vue-next'
import items from '../data/cn/items.min.json'
import furniture from '../data/cn/furniture.min.json'
import { image, type Student } from './student-data'

const props = defineProps<{ student: Student; bgm:Record<string,string> }>()
const faces = import.meta.glob<string>('../images/ui/Cafe_Interaction_Gift_*.png',{eager:true,import:'default'})
const all = ref(false)
const icons = import.meta.glob<string>('../images/{item,furniture}/icon/*.webp', { eager:true, import:'default' })
const lobby = props.student.MemoryLobby?.find(Boolean)
const talk = props.student.MomoTalk?.find(levels => levels.length)
const seats = (props.student.FurnitureInteraction?.[0] ?? []).flatMap(([id]) => {
  const item = furniture[String(id) as keyof typeof furniture]
  return item ? [item] : []
})
interface Gift {
  Category:string; Name:string; Desc:string; Icon:string; Rarity:string; Tags:string[]; ExpValue:number
}
const common = new Set(['BC','Bc','ew'])
const tags = new Set([...props.student.FavorItemTags, ...props.student.FavorItemUniqueTags ?? [], ...common])
const gifts = (Object.values(items) as Gift[]).filter(item => item.Category === 'Favor').map(item => {
  const rank = Math.min(3,item.Tags.filter(tag => tags.has(tag)).length)
  const matches = rank > item.Tags.filter(tag=>common.has(tag)).length
  return { ...item, matches, rank, points: item.ExpValue * (1 + rank) }
}).sort((a,b) => b.points - a.points)
const visible = computed(() => all.value ? gifts : gifts.filter(item => item.matches))
</script>

<template>
  <div class="stories">
    <template v-if="student.ProfileIntroduction">
      <h2>简介</h2>
      <p class="multiline">{{ String(student.ProfileIntroduction).replace(/\n+/g, '\n') }}</p>
    </template>
    <blockquote v-if="student.CharacterSSRNew">“{{ student.CharacterSSRNew }}”</blockquote>
    <template v-if="lobby || talk">
      <h2>{{ lobby ? '纪念大厅' : 'MomoTalk' }}</h2>
      <div class="unlock">
        <div v-if="lobby">
          <img :src="image(`student/lobby/${student.Id}.webp`)" alt="">
          <div>羁绊等级达到 {{ lobby }} 后解锁
            <small v-if="student.MemoryLobbyBGM"><Music :size="15" />{{ bgm[String(student.MemoryLobbyBGM)] || `主题 ${student.MemoryLobbyBGM}` }}</small>
          </div>
        </div>
        <div v-if="talk"><img src="../images/ui/Icon_MomoTalk.png" alt="">MomoTalk 剧情解锁：{{ talk.join(' ') }}</div>
      </div>
    </template>
    <div class="gift-title"><h2>喜欢的礼物</h2><label><input v-model="all" type="checkbox">显示所有</label></div>
    <div class="rewards">
      <span v-for="gift in visible" :key="gift.Icon" :class="gift.Rarity" tabindex="0" :title="`${gift.Name}\n${gift.Desc}`">
        <img :src="icons[`../images/item/icon/${gift.Icon}.webp`]" :alt="gift.Name">
        <b :title="`好感经验 +${gift.points}`"><img :src="faces[`../images/ui/Cafe_Interaction_Gift_0${gift.rank+1}.png`]" :alt="`好感 ${gift.rank+1} 档`">{{ gift.points }}</b>
      </span>
    </div>
    <template v-if="seats.length">
      <h2>家具互动</h2>
      <div class="rewards furniture">
        <span v-for="seat in seats" :key="seat.Id" :class="seat.Rarity" :title="`${seat.Name}\n${seat.Desc}`">
          <img :src="icons[`../images/furniture/icon/${seat.Icon}.webp`]" :alt="seat.Name">
        </span>
      </div>
    </template>
  </div>
</template>
