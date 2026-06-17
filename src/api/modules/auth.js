// 认证接口：负责登录、管理员资料、统计概览与退出登录请求
import request from '../../utils/request'

function toPascalCase(value = '') {
  return String(value)
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join('')
}

function normalizeMenuPath(path = '') {
  const value = String(path || '').trim()

  if (!value) {
    return ''
  }

  return value.startsWith('/') ? value : `/${value}`
}

function normalizeMenuTree(menuList = []) {
  return menuList
    .filter((item) => item && item.status === 1 && item.menu === 1)
    .map((item) => {
      const children = normalizeMenuTree(item.child || [])

      return {
        id: item.id,
        parentId: item.rule_id,
        title: item.name || '',
        path: normalizeMenuPath(item.frontpath),
        icon: toPascalCase(item.icon || ''),
        order: Number(item.order || 0),
        children,
        raw: item
      }
    })
    .sort((prev, next) => prev.order - next.order)
}

function normalizeProfilePayload(payload = {}) {
  const roleName = payload.role?.name || ''

  return {
    userInfo: {
      id: payload.id || 0,
      name: payload.username || '',
      username: payload.username || '',
      avatar: payload.avatar || '',
      deptName: roleName || '未分配角色',
      role: payload.role || null,
      super: payload.super || 0
    },
    roles: roleName ? [roleName] : [],
    permissions: payload.ruleNames || [],
    menus: normalizeMenuTree(payload.menus || [])
  }
}

function normalizeStatisticsPanels(panelList = []) {
  return panelList.map((item) => ({
    title: item.title || '',
    value: item.value ?? 0,
    tag: item.unit || '',
    tagTone: item.unitColor || 'primary',
    label: item.subTitle || '',
    total: item.subValue ?? ''
  }))
}

// 登录接口：提交账号密码获取 token
export async function loginApi(payload) {
  return await request({
    url: '/login',
    method: 'post',
    data: payload
  })
}

// 管理员资料接口：获取当前管理员信息、权限点与菜单树
export async function getInfoApi() {
  const data = await request({
    url: '/getinfo',
    method: 'post'
  })

  return normalizeProfilePayload(data || {})
}

// 首页统计接口：获取首页卡片所需的统计面板数据
export async function getStatistics1Api() {
  const data = await request({
    url: '/statistics1',
    method: 'get'
  })

  return normalizeStatisticsPanels(data?.panels || [])
}

// 退出接口：通知服务端清理当前登录态
export async function logoutApi() {
  return await request({
    url: '/logout',
    method: 'post'
  })
}

// 修改密码接口：用于后续修改管理员密码场景
export async function changePasswordApi(data) {
  return await request({
    url: '/updatepassword',
    method: 'post',
    data
  })
}
// echart图表接口
export async function getechartapi(params= { type: 'hour' }) {
  return await request({
    url: '/statistics3',
    method: 'get',
    params
  })
}
// 商品交易提示接口
export async function getProductTradingTips() {
  return await request({
    url: '/statistics2',
    method: 'get'
  })
}
// 图库列表
export async function getImageliebiao(page = 1,params= { limit: '10'}) {
  return await request({
    url: `/image_class/${page}`,
    method: 'get',
    params
  })
}
// 增加图库分类
export async function addGallery(data) {
  return await request({
    url: '/image_class',
    method: 'post',
    data
  })
}
// 修改图库分类名称
export async function modifyGallery(id, data) {
  return await request({
    url: `/image_class/${id}`,
    method: 'post',
    data
  })
}
// 删除图库分类
export async function deleteGallery(id) {
  return await request({
    url: `/image_class/${id}/delete`,
    method: 'post'
  })
}
// 指定分类下的图片列表
export async function getClassifiedImages(id,page = 1,params) {
  return await request({
    url: `/image_class/${id}/image/${page}`,
    method: 'get',
    params
  })
}
//图片上传接口
export async function uploadImage(data) {
  return await request({
    url: '/image/upload',
    method: 'post',
    data
  })
}
// 删除图片接口
export async function deleteImage(data) {
  return await request({
    url: '/image/delete_all',
    method: 'post',
    data
  })
}
// 公告列表
export async function getAnnouncement(page,params) {
  return await request({
    url: `/notice/${page}`,
    method: 'get',
    params
  })
}
// 新增公告
export async function addNotification(data) {
  return await request({
    url: '/notice',
    method: 'post',
    data
  })
}
// 修改公告
export async function modifyNotification(id, data) {
  return await request({
    url: `/notice/${id}`,
    method: 'post',
    data
  })
}
// 删除公告
export async function deleteNotification(id) {
  return await request({
    url: `/notice/${id}/delete`,
    method: 'post'
  })
}
// 获取管理员列表
export async function getAdminList(page,params) {
  return await request({
    url: `/manager/${page}`,
    method: 'get',
    params
  })
}
// 修改管理员状态
export async function modifyAdminStatus(id, data) {
  return await request({
    url: `/manager/${id}/update_status`,
    method: 'post',
    data
  })
}
// 新增管理员
export async function addAdmin(data) {
  return await request({
    url: '/manager',
    method: 'post',
    data
  })
}
// 修改管理员信息
export async function modifyAdmin(id, data) {
  return await request({
    url: `/manager/${id}`,
    method: 'post',
    data
  })
}
// 删除管理员
export async function deleteAdmin(id) {
  return await request({
    url: `/manager/${id}/delete`,
    method: 'post'
  })
}
// 菜单权限列表
export async function getMenuList() {
  return await request({
    url: '/rule/1',
    method: 'get'
  })
}

//获取角色列表
export async function getRoleList(page) {
  return await request({
    url: `/role/${page}`,
    method: 'get'
  })
}
// 获取商品规格列表
export async function getGoodsSpecificationList(page) {
  return await request({
    url: `/skus/${page}`,
    method: 'get'
  })
}
// 批量删除商品规格
export async function deleteGoodsSpecification(data) {
  return await request({
    url: '/skus/delete_all',
    method: 'post',
    data
  })
}
// 新增商品规格
export async function addGoodsSpecification(data) {
  return await request({
    url: '/skus',
    method: 'post',
    data
  })
}
// 修改商品规格
export async function modifyGoodsSpecification(id, data) {
  return await request({
    url: `/skus/${id}`,
    method: 'post',
    data
  })
}
// 修改商品规格状态
export async function modifyGoodsSpecificationStatus(id, data) {
  return await request({
    url: `/skus/${id}/update_status`,
    method: 'post',
    data
  })
}
// 获取优惠券列表
export async function getCouponList(page) {
  return await request({
    url: `/coupon/${page}`,
    method: 'get'
  })
}
// 新增优惠券
export async function addCoupon(data) {
  return await request({
    url: '/coupon',
    method: 'post',
    data
  })
}
//修改优惠券
export async function modifyCoupon(id, data) {
  return await request({
    url: `/coupon/${id}`,
    method: 'post',
    data
  })
}
//删除优惠券
export async function deleteCoupon(id) {
  return await request({
    url: `/coupon/${id}/delete`,
    method: 'post'
  })
}
// 失效优惠券
export async function invalidCoupon(id, data) {
  return await request({
    url: `/coupon/${id}/update_status`,
    method: 'post',
    data
  })
}
// 获取商品列表
export async function getGoodsList(page, params) {
  return await request({
    url: `/goods/${page}`,
    method: 'get',
    params
  })
}
// 新增商品
export async function addGoods(data) {
  return await request({
    url: '/goods',
    method: 'post',
    data
  })
}
// 修改商品
export async function modifyGoods(id, data) {
  return await request({
    url: `/goods/${id}`,
    method: 'post',
    data
  })
}
//批量删除商品
export async function deleteGoods(data) {
  return await request({
    url: '/goods/delete_all',
    method: 'post',
    data
  })
}
//添加商品规格
export async function addGoodsSpecificationApi(data) {
  return await request({
    url: '/goods_skus_card',
    method: 'post',
    data
  })
}
//修改商品规格
export async function modifyGoodsSpecificationApi(id, data) {
  return await request({
    url: `/goods_skus_card/${id}`,
    method: 'post',
    data
  })
}
//删除商品规格
export async function deleteGoodsSpecificationApi(id) {
  return await request({
    url: `/goods_skus_card/${id}/delete`,
    method: 'post'
  })
}
// 添加商品规格值
export async function addGoodsSpecificationValueApi(data) {
  return await request({
    url: '/goods_skus_card_value',
    method: 'post',
    data
  })
}
//删除商品规格值
export async function deleteGoodsSpecificationValueApi(id) {
  return await request({
    url: `/goods_skus_card_value/${id}/delete`,
    method: 'post'
  })
}









// -------------------- 接口书写示例：后续新增接口可直接复制修改 --------------------

// GET 示例：不带参数，适合详情、配置、状态类接口
export async function getSystemConfigApi() {
  return await request({
    url: '/systemconfig',
    method: 'get'
  })
}

// GET 示例：带 query 参数，适合列表、筛选、分页类接口
export async function getNoticeListApi(params) {
  return await request({
    url: '/notice/list',
    method: 'get',
    params
  })
}

// POST 示例：提交表单数据，适合新增、登录、保存类接口
export async function createNoticeApi(data) {
  return await request({
    url: '/notice/create',
    method: 'post',
    data
  })
}

// POST 示例：路径带 id，适合修改、审核、状态变更类接口
export async function updateNoticeApi(id, data) {
  return await request({
    url: `/notice/${id}/update`,
    method: 'post',
    data
  })
}

// POST 示例：只传 id 做删除或单条操作
export async function deleteNoticeApi(id) {
  return await request({
    url: `/notice/${id}/delete`,
    method: 'post'
  })
}
