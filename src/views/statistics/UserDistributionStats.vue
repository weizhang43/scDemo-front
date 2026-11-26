<template>
  <div class="stats-page">
    <el-card>
      <div slot="header" class="card-header">
        <div class="header-left">
          <span class="card-title">用户分布统计</span>
          <span class="header-meta">共 {{ total }} 名用户有地址记录</span>
        </div>
      </div>
      <el-table
        v-loading="loading"
        :data="tableData"
        border
        stripe
        style="width: 100%;"
        :header-cell-style="{ background: '#f5f7fb', color: '#4a5568', fontWeight: 600 }"
      >
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="province" label="省份" min-width="160" align="center">
          <template slot-scope="scope">
            <el-tag size="mini" effect="plain">{{ scope.row.province }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="cnt" label="用户数" min-width="120" align="center" />
        <el-table-column label="占比" min-width="120" align="center">
          <template slot-scope="scope">{{ percentOf(scope.row.cnt) }}</template>
        </el-table-column>
      </el-table>
      <div ref="chart" class="stats-chart" />
    </el-card>
  </div>
</template>

<script>
import { getUserDistribution } from '../../api/statistics';
import echarts from './echarts';
import chinaGeoJson from '../../assets/map/china.json';

const PROVINCE_NAME_MAP = {
  '北京': '北京市',
  '天津': '天津市',
  '上海': '上海市',
  '重庆': '重庆市',
  '河北': '河北省',
  '山西': '山西省',
  '辽宁': '辽宁省',
  '吉林': '吉林省',
  '黑龙江': '黑龙江省',
  '江苏': '江苏省',
  '浙江': '浙江省',
  '安徽': '安徽省',
  '福建': '福建省',
  '江西': '江西省',
  '山东': '山东省',
  '河南': '河南省',
  '湖北': '湖北省',
  '湖南': '湖南省',
  '广东': '广东省',
  '广西': '广西壮族自治区',
  '海南': '海南省',
  '四川': '四川省',
  '贵州': '贵州省',
  '云南': '云南省',
  '西藏': '西藏自治区',
  '陕西': '陕西省',
  '甘肃': '甘肃省',
  '青海': '青海省',
  '宁夏': '宁夏回族自治区',
  '新疆': '新疆维吾尔自治区',
  '内蒙古': '内蒙古自治区',
  '台湾': '台湾省',
  '香港': '香港特别行政区',
  '澳门': '澳门特别行政区'
};

function geoName(province) {
  if (!province) return '';
  const t = province.trim();
  if (PROVINCE_NAME_MAP[t]) return PROVINCE_NAME_MAP[t];
  if (t.endsWith('省') || t.endsWith('市') || t.endsWith('区')) return t;
  return t;
}

export default {
  name: 'UserDistributionStats',
  data() {
    return {
      loading: false,
      tableData: [],
      hasDeactivated: false,
      pageActive: true,
      dataRequest: 0
    };
  },
  computed: {
    total() {
      return this.tableData.reduce((sum, r) => sum + r.cnt, 0);
    }
  },
  created() {
    this.fetchData();
  },
  mounted() {
    echarts.registerMap('china', chinaGeoJson);
    this.chart = echarts.init(this.$refs.chart);
    this.renderChart();
    window.addEventListener('resize', this.handleResize);
  },
  activated() {
    if (!this.hasDeactivated) return;
    this.pageActive = true;
    window.addEventListener('resize', this.handleResize);
    this.fetchData();
    this.$nextTick(() => { if (this.pageActive) this.handleResize(); });
  },
  deactivated() {
    this.hasDeactivated = true;
    this.pageActive = false;
    this.dataRequest += 1;
    this.loading = false;
    window.removeEventListener('resize', this.handleResize);
  },
  beforeDestroy() {
    this.pageActive = false;
    this.dataRequest += 1;
    window.removeEventListener('resize', this.handleResize);
    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }
  },
  methods: {
    fetchData() {
      this.loading = true;
      const request = ++this.dataRequest;
      getUserDistribution().then(res => {
        if (!this.pageActive || request !== this.dataRequest) return;
        this.tableData = (res.dataList || []).map(r => ({
          province: r.province || '未知',
          cnt: r.cnt || 0
        }));
        this.renderChart();
      }).finally(() => {
        if (this.pageActive && request === this.dataRequest) this.loading = false;
      });
    },
    percentOf(cnt) {
      if (!this.total) return '0%';
      return (cnt * 100 / this.total).toFixed(1) + '%';
    },
    renderChart() {
      if (!this.chart) return;
      const maxCnt = this.tableData.length ? Math.max(...this.tableData.map(r => r.cnt)) : 1;
      this.chart.setOption({
        tooltip: {
          trigger: 'item',
          formatter: function(params) {
            if (params.data && params.data.value !== undefined) {
              return params.name + '<br/>用户数：' + params.data.value;
            }
            return params.name + '<br/>用户数：0';
          }
        },
        visualMap: {
          min: 0,
          max: maxCnt,
          left: 'left',
          bottom: 'bottom',
          text: ['高', '低'],
          calculable: true,
          inRange: { color: ['#e0e7ff', '#667eea', '#764ba2'] }
        },
        series: [{
          type: 'map',
          map: 'china',
          roam: true,
          zoom: 1.2,
          label: { show: false },
          emphasis: {
            label: { show: true },
            itemStyle: { areaColor: '#ffd166' }
          },
          data: this.tableData.map(r => ({
            name: geoName(r.province),
            value: r.cnt
          }))
        }]
      });
    },
    handleResize() {
      if (this.chart) this.chart.resize();
    }
  }
};
</script>

<style scoped>
.stats-page >>> .el-card {
  border: none;
  border-radius: var(--radius-sm);
  box-shadow: 0 2px 12px var(--color-primary-light);
}
.header-meta {
  font-size: 12px;
  color: var(--color-primary);
  background: #eef0ff;
  padding: 2px 10px;
  border-radius: var(--radius-md);
}
.stats-chart {
  height: 500px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px dashed #e4e7ed;
}
</style>