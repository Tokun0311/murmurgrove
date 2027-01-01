# murmurgrove cursor — restore original design

撤销上一版原生光标改动。首页、iframe 与内页恢复同一套原始绿光鼠标。所有颜色、光晕、混合、线宽、模糊、580ms拖尾、48点上限、12ms采样、静止及淡出时序与原始版本一致。原有CSS恢复为原压缩包的原始字节。

## 安装
1. 关闭编辑器及开发服务。保留原始代码、原压缩包及当前项目备份。
2. 将压缩包中的 src、public、tests 三个目录合并进入原 tow-archive 根目录（只替换包含的文件）。如果后来修改过这些文件，先检查 manifest.json 或 GitHub Desktop diff，别覆盖新的修改。
3. 删除上一次补丁新增的两个不再使用的文件：public/cursors/home-luminous-v1.png、public/cursors/home-light-trail.mjs（如果存在）。原有其他 cursor 资源不要删除。
4. 运行 node scripts/check-project.mjs、npm run build、npm run dev；确认无误后手动提交 GitHub Desktop。

## 性能优化（未重新设计鼠标）
- 使用原绘图算法，局部清除上一次绘制区域，不每帧清除全屏。
- 静止光点在原本不发生变化的阶段暂停渲染；原淡出阶段照常执行。
- iframe 同源直接发送坐标，不经异步 postMessage 队列及合成 PointerEvent（兼容旧缓存消息）；不节流鼠标采样，不改变头部跟随规则。

## 验证
- 128 项回归测试通过；728 页构建通过。
- 在真实 Chromium Canvas 对同一组输入、17张采样帧（2x DPR、含静止/淡出）进行原版与修复版像素比较，全部一致。
- 本地实际构建首页验证：内外都使用原共享绿光；iframe 直接传入10个坐标；真实光点绘制成功；reduced-motion 默认指针恢复；没有捕获到脚本异常。
- 尚未测量实际用户设备的帧率，不宣称卡顿彻底消失；未自动推送或部署。
