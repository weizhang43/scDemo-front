import { MessageBox } from 'element-ui';

/**
 * 全站统一的操作确认弹窗，固化标题、按钮文案与 type，避免各页面风格各异。
 * 返回 Promise，用户取消时 reject('cancel')。
 */
function ask(message, { title = '操作确认', type = 'warning', confirmText = '确定', cancelText = '取消' } = {}) {
  return MessageBox.confirm(message, title, {
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    type,
    distinguishCancelAndClose: true
  });
}

/** 删除确认：统一"删除确认"标题与 danger 语义 */
export function confirmDelete(name) {
  const target = name ? `「${name}」` : '';
  return ask(`确认删除${target}吗？此操作不可恢复。`, {
    title: '删除确认',
    type: 'warning',
    confirmText: '删除',
    cancelText: '取消'
  });
}

/** 通用操作确认（取消订单、撤销、发货等），传入自定义文案 */
export function confirmAction(message, confirmText = '确定') {
  return ask(message, { title: '操作确认', type: 'warning', confirmText });
}

/** 危险操作二次确认（退款审核、放弃支付等） */
export function confirmDanger(message, confirmText = '确定') {
  return ask(message, { title: '重要操作确认', type: 'error', confirmText });
}

export default { ask, confirmDelete, confirmAction, confirmDanger };
