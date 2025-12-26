---
name: 优化单条需求操作：避免全量读写
overview: 重构 `RequirementsManager` 和 `DatabaseStorageAdapter`，为数据库存储添加单条操作（insert/update/delete），避免每次操作都读取和保存所有数据，大幅提升性能。
todos: []
---

