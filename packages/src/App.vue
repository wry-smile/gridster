<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Gridster, GridsterPropsType } from './components';
import { CompactTypeEnum, GridTypeEnum } from './components/Gridster/enum';
import { GridsterItemType } from './components/GridsterItem/types/props';
import { GridsterItem } from './components/GridsterItem';

const options = reactive<GridsterPropsType>({
  gridType: GridTypeEnum.Fit,
  compactType: CompactTypeEnum.None,
  maxCols: 10,
  maxRows: 10,
  pushItems: true,
  draggable: {
    enabled: true
  },
  resizable: {
    enabled: true
  }
})

const items = ref<GridsterItemType[]>([
  { cols: 2, rows: 1, y: 0, x: 0 },
  { cols: 2, rows: 2, y: 0, x: 2 },
  { cols: 1, rows: 1, y: 0, x: 4 },
  { cols: 3, rows: 2, y: 1, x: 4 },
  { cols: 1, rows: 1, y: 4, x: 5 },
  { cols: 1, rows: 1, y: 2, x: 1 },
  { cols: 2, rows: 2, y: 5, x: 5 },
  { cols: 2, rows: 2, y: 3, x: 2 },
  { cols: 2, rows: 1, y: 2, x: 2 },
  { cols: 1, rows: 1, y: 3, x: 4 },
  { cols: 1, rows: 1, y: 0, x: 6 }
])

const compactType = ref(CompactTypeEnum.None)
const handleClick = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value as CompactTypeEnum
  options.compactType = value!
  compactType.value = value
}
</script>

<template>
  <main class="main">
    <select v-model="compactType" @change="handleClick">
      <option v-for="item in Object.values(CompactTypeEnum)" :value="item" :key="item">{{ item }}</option>
    </select>
    <Gridster :options="options">
      <template v-for="(_item, index) in items" :key="index">
        <GridsterItem v-model:item="items[index]" />
      </template>
    </Gridster>
  </main>
</template>

<style>
html,
body,
#app {
  width: 100%;
  height: 100%;
  padding: 0;
  margin: 0;
}

* {
  box-sizing: border-box;
}

.main {
  width: 100%;
  height: 100%;
  padding: 16px;
  background-color: darkgrey;
}

.gridster-item-content {
  background-color: #fff;
  padding: 16px;
}
</style>
