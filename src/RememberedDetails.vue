<script setup lang="ts">
import {ref} from 'vue'
const props=defineProps<{name:string}>()
const key=`atlas-section:${props.name}`
const open=ref(false)
try { open.value=localStorage.getItem(key)==='true' } catch {}
function remember(event:Event) {
  open.value=(event.target as HTMLDetailsElement).open
  try { localStorage.setItem(key,String(open.value)) } catch {}
}
</script>
<template>
  <details :open="open" @toggle="remember"><slot/></details>
</template>
