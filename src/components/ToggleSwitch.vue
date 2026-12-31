<template>
  <!-- 開關：checked／disabled／@change 直接傳給裡面的 checkbox -->
  <label class="switch">
    <input type="checkbox" v-bind="$attrs" />
    <span class="switch-track" />
  </label>
</template>

<script setup>
defineOptions({ inheritAttrs: false })
</script>
