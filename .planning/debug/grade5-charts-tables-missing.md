---
status: investigating
trigger: "五年级上册和下册的知识点图表和表格全部丢失"
created: 2026-05-27T10:00:00Z
updated: 2026-05-27T10:45:00Z
---

## Current Focus
next_action: "搜索题目级别图表生成代码和知识点级别图表配置"
hypothesis: "知识点图表代码路径与题目级别图表类似，可能在某处缺失或未调用"
test: "搜索 kpChart、knowledgePoint.*chart、visualConfig 相关代码"
expecting: "找到图表生成的代码逻辑和 grade5 的知识点图表配置"

## Symptoms
expected: 五年级上册/下册知识点应该有对应的图表和表格
actual: 图和表全部丢失了
errors: 没有错误信息
reproduction: 之前正常，后来丢失
started: 最近才发现

## Eliminated

## Evidence

## Resolution
root_cause: 待确定
fix:
verification:
files_changed: []