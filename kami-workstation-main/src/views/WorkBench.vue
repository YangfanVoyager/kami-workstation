<template>
  <div class="workbench">
    <!-- 顶部快速操作区 -->
    <div class="quick-actions">
      <div class="type-selector">
        <el-segmented v-model="store.currentType" :options="typeOptions" size="large" />
      </div>
      
      <div class="stock-info">
        <div class="stock-card">
          <span class="stock-label">可用库存</span>
          <span class="stock-value">{{ store.availableKami.length }}</span>
          <span class="stock-unit">张</span>
        </div>
      </div>
    </div>

    <!-- 快速提取按钮 -->
    <div class="extract-section">
      <h3 class="section-title">快速提取</h3>
      <div class="extract-grid">
        <el-button
          v-for="n in extractCounts"
          :key="n"
          :type="n <= 3 ? 'primary' : 'success'"
          size="large"
          class="extract-btn"
          :disabled="store.availableKami.length < n"
          @click="openSellDialog(n)"
        >
          <span class="btn-number">{{ n }}</span>
          <span class="btn-unit">张</span>
        </el-button>
      </div>
    </div>

    <!-- 直接销售折叠面板 -->
    <el-collapse v-model="activeCollapse" class="direct-sale-collapse">
      <el-collapse-item name="direct">
        <template #title>
          <div class="collapse-title">
            <el-icon><Plus /></el-icon>
            <span>直接销售记录</span>
            <el-tag type="warning" size="small" effect="plain">不经过库存</el-tag>
          </div>
        </template>
        
        <el-form :model="directSaleForm" label-position="top" class="direct-form">
          <el-row :gutter="12">
            <el-col :span="12">
              <el-form-item label="业务类型">
                <el-select v-model="directSaleForm.type" style="width: 100%">
                  <el-option label="骁龙副本" value="骁龙副本" />
                  <el-option label="小小" value="小小" />
                  <el-option label="其它脚本" value="其它脚本" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="数量">
                <el-input-number v-model="directSaleForm.count" :min="1" :max="100" style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-row :gutter="12">
            <el-col :span="12">
              <el-form-item label="成本">
                <el-input-number v-model="directSaleForm.cost" :min="1" :max="1000" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="售价">
                <el-input-number v-model="directSaleForm.price" :min="1" :max="1000" style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="卡密文本（自动识别）">
            <el-input
              v-model="directSaleForm.codeText"
              type="textarea"
              :rows="3"
              placeholder="粘贴卡密，自动识别数量和类型"
              @input="onCodeTextChange"
            />
          </el-form-item>

          <div v-if="extractedCodes.length > 0" class="extract-result">
            <el-alert
              :title="`识别 ${extractedCodes.length} 个卡密 = ${directSaleForm.count} 张`"
              type="success"
              :closable="false"
            />
          </div>

          <el-form-item>
            <el-button 
              type="warning" 
              size="large" 
              style="width: 100%" 
              :loading="submitting"
              @click="submitDirectSale"
            >
              记录销售 {{ directSaleForm.count }} 张
            </el-button>
          </el-form-item>
        </el-form>
      </el-collapse-item>
    </el-collapse>

    <!-- 售价选择弹窗 -->
    <el-dialog
      v-model="sellDialogVisible"
      title="选择售价"
      width="90%"
      :fullscreen="isMobile"
      center
      class="price-dialog"
    >
      <div class="price-list">
        <el-button
          v-for="price in presetPrices"
          :key="price"
          size="large"
          class="price-btn"
          @click="confirmSell(price)"
        >
          <span class="price-symbol">¥</span>
          <span class="price-value">{{ price }}</span>
        </el-button>
      </div>
      <div class="custom-price">
        <el-button size="large" type="primary" @click="showCustomPrice = true">
          自定义价格
        </el-button>
      </div>
    </el-dialog>

    <!-- 自定义价格弹窗 -->
    <el-dialog
      v-model="showCustomPrice"
      title="输入价格"
      width="90%"
      :fullscreen="isMobile"
      center
    >
      <el-input-number v-model="customPrice" :min="1" :max="1000" size="large" style="width: 100%" />
      <template #footer>
        <el-button @click="showCustomPrice = false">取消</el-button>
        <el-button type="primary" @click="confirmSell(customPrice)">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { useKamiStore } from '@/stores/kami'
import { copyToClipboard, extractCodes, calculateTotalCount } from '@/utils/export'
import type { DirectSaleRecord } from '@/types/kami'

const store = useKamiStore()
const isMobile = ref(false)
const sellDialogVisible = ref(false)
const showCustomPrice = ref(false)
const pendingCount = ref(0)
const customPrice = ref(50)
const presetPrices = [40, 43, 45, 50]
const submitting = ref(false)
const activeCollapse = ref([])

// 提取数量配置
const extractCounts = [1, 2, 3, 6, 10, 20]

// 业务类型选项
const typeOptions = [
  { label: '骁龙副本', value: '骁龙副本' },
  { label: '小小', value: '小小' },
  { label: '其它脚本', value: '其它脚本' },
]

function checkMobile() {
  isMobile.value = window.innerWidth < 992
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

// 直接销售表单
const directSaleForm = reactive({
  type: '骁龙副本',
  cost: 40,
  price: 50,
  count: 1,
  codeText: '',
})

const extractedCodes = ref<string[]>([])

function onCodeTextChange() {
  extractedCodes.value = extractCodes(directSaleForm.codeText)
  if (extractedCodes.value.length > 0) {
    const result = calculateTotalCount(extractedCodes.value)
    directSaleForm.count = result.total
  }
}

function openSellDialog(count: number) {
  if (store.availableKami.length < count) {
    ElMessage.warning('库存不足！')
    return
  }
  pendingCount.value = count
  sellDialogVisible.value = true
}

async function confirmSell(price: number) {
  try {
    const target = store.availableKami.slice(0, pendingCount.value)
    const ids = target.map((k) => k.id)
    const codes = target.map((k) => k.code).join('\n')

    await store.sellBatch(ids, price)
    await copyToClipboard(codes)

    sellDialogVisible.value = false
    showCustomPrice.value = false

    ElMessage.success(`已提取 ${pendingCount.value} 张，总价 ¥${price * pendingCount.value}`)
  } catch (error) {
    ElMessage.error('提取失败')
  }
}

async function submitDirectSale() {
  if (directSaleForm.count < 1) {
    ElMessage.warning('数量不能小于1')
    return
  }

  submitting.value = true
  try {
    const promises = []
    for (let i = 0; i < directSaleForm.count; i++) {
      const record: DirectSaleRecord = {
        code: extractedCodes.value[i] || `DIRECT-${Date.now()}-${i}`,
        type: directSaleForm.type,
        cost: directSaleForm.cost,
        price: directSaleForm.price,
        sold_at: new Date().toISOString(),
      }
      promises.push(store.addDirectSaleRecord(record))
    }

    await Promise.all(promises)
    ElMessage.success(`已记录 ${directSaleForm.count} 张销售`)
    
    // 重置表单
    directSaleForm.count = 1
    directSaleForm.codeText = ''
    extractedCodes.value = []
    activeCollapse.value = []
  } catch (error) {
    ElMessage.error('记录失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.workbench {
  padding: 16px;
  max-width: 600px;
  margin: 0 auto;
}

/* 顶部快速操作 */
.quick-actions {
  margin-bottom: 20px;
}

.type-selector {
  margin-bottom: 16px;
}

.type-selector :deep(.el-segmented) {
  width: 100%;
}

.stock-info {
  display: flex;
  justify-content: center;
}

.stock-card {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
  color: #fff;
  padding: 20px 40px;
  border-radius: 16px;
  text-align: center;
  box-shadow: 0 4px 12px rgba(103, 194, 58, 0.3);
}

.stock-label {
  display: block;
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.stock-value {
  font-size: 48px;
  font-weight: bold;
  line-height: 1;
}

.stock-unit {
  font-size: 16px;
  margin-left: 4px;
}

/* 提取区域 */
.extract-section {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0 0 16px 0;
}

.extract-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.extract-btn {
  height: 64px;
  width: 100% !important;
  min-width: unset !important;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 0 !important;
  margin: 0 !important;
}

.btn-number {
  font-size: 24px;
  font-weight: bold;
  line-height: 1;
}

.btn-unit {
  font-size: 12px;
}

/* 直接销售折叠面板 */
.direct-sale-collapse {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.direct-sale-collapse :deep(.el-collapse-item__header) {
  padding: 16px 20px;
  font-size: 16px;
  font-weight: 500;
}

.collapse-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.direct-form {
  padding: 0 20px 20px;
}

.extract-result {
  margin-bottom: 16px;
}

/* 价格弹窗 */
.price-dialog :deep(.el-dialog__body) {
  padding: 20px;
}

.price-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.price-btn {
  height: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.price-symbol {
  font-size: 16px;
}

.price-value {
  font-size: 32px;
  font-weight: bold;
}

.custom-price {
  text-align: center;
}

.custom-price .el-button {
  width: 100%;
  height: 48px;
}

/* PC端适配 */
@media (min-width: 992px) {
  .workbench {
    max-width: none;
    padding: 24px;
  }

  .extract-grid {
    grid-template-columns: repeat(6, 1fr);
  }

  .stock-card {
    padding: 24px 60px;
  }

  .stock-value {
    font-size: 56px;
  }

  .price-list {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
