// 'use client';

// import * as React from 'react';
// import { useState } from 'react';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@kit/ui/dialog';
// import { Button } from '@kit/ui/button';
// // Switch 组件按你项目已有的路径替换（shadcn: '@/components/ui/switch'；makerkit: '@kit/ui/switch'）
// import { Switch } from '@kit/ui/switch';

// // 定义了团队成员的数据结构 Member
// type Member = {
//   userId: string;
//   name: string;
//   email: string;
//   role: 'owner' | 'admin' | 'member' | string;
// };

// // 先用假数据结构，后面要从数据库传入
// const MOCK: Member[] = [
//   { userId: 'u1', name: 'Jane',  email: 'owner@example.com', role: 'owner' },
//   { userId: 'u2', name: 'Max',   email: 'admin@example.com', role: 'admin' },
//   { userId: 'u3', name: 'Lee',  email: 'lee@example.com',   role: 'member' },
// ];

// type Props = {
//   accountId: string;
//   canEdit?: boolean;   // 先不连后端，默认 true；接入角色后再传真实值
//   children: React.ReactNode; // 作为触发器（页面现有的 manage API accesss utton）
// };


// // accountId：当前团队账号 ID，暂时没用到，未来可能用于后端请求。
// // canEdit：是否有权限编辑此弹窗中的内容。默认 true。
// // children：外部传进来的按钮（如“Manage API access”），用作打开弹窗的触发器。
// export function ManageApiAccessModal({ accountId, canEdit = true, children }: Props) {
//   const [open, setOpen] = useState(false); //open：控制 Dialog（弹窗）是否打开
//   // owner 永远视为开启，这里只把非 owner 记在本地状态
//   const [allowed, setAllowed] = useState<Set<string>>(new Set(['u2']));
//   //allowed：哪些成员被允许管理 API keys
//   //初始值是一个 Set，只包含 u2（Admin Max）

//   const toggle = (id: string, next: boolean) => {
//     setAllowed(prev => {
//       const s = new Set(prev);
//       if (next) s.add(id); else s.delete(id);
//       return s;
//     });
//   };

//   return (
//     // open 决定是否显示弹窗，onOpenChange 绑定打开/关闭（使用 @kit/ui/dialog 提供的 Dialog 组件）
//     <Dialog open={open} onOpenChange={setOpen}>
//       <DialogTrigger asChild> 
//         {/* 用你传进来的按钮作为触发器（保留 outline 样式），DialogTrigger 用 asChild 包裹了外部传入的按钮 children */}
//         {children}
//       </DialogTrigger>

//       {/* Dialog 的主内容区域，最大宽度为 2xl */}
//       <DialogContent className="max-w-2xl">
//         <DialogHeader>
//           <DialogTitle>Who can manage API keys?</DialogTitle> 
//           <p className="text-sm text-muted-foreground">
//             Toggle to allow members to create/delete/reorder API keys for this workspace.
//             {/* 副标题说明了权限的意义：授权后该成员可以对 API keys 进行管理 */}
//           </p>
//         </DialogHeader>

//         <div className="mt-4 divide-y rounded-2xl border">
//           {MOCK.map((m) => {
//             const forced = m.role === 'owner';                  // owner 恒为开启且不可改
//             const checked = forced || allowed.has(m.userId);     //checked 表示该成员是否被授权（owner 或 allowed 中包含）
//             return (
//               <div key={m.userId} className="flex items-center justify-between px-4 py-3">
//                 {/* 左边是成员信息（名字、邮箱、角色） */}
//                 <div className="flex flex-col">
//                   <span className="text-sm font-medium">{m.name}</span>
//                   <span className="text-xs text-muted-foreground">{m.email} · {m.role}</span>
//                 </div>

//                 <div className="flex items-center gap-3">
//                   {forced && <span className="text-xs text-muted-foreground">Owner (always on)</span>}
//                   <Switch
//                     //如果是 owner 或者 !canEdit，开关会被禁用
//                     //切换开关后会调用 toggle() 更新 allowed 状态
//                     disabled={!canEdit || forced}
//                     checked={checked}
//                     onCheckedChange={(v) => toggle(m.userId, v)}
//                     aria-label={`Allow ${m.name} to manage API keys`}
//                   />
//                 </div>
//               </div>
//             );
//           })}
//         </div>

//         <DialogFooter>
//           <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
//           {/* 一个 "Close" 按钮，用于关闭弹窗 */}
//         </DialogFooter>
//       </DialogContent>
//     </Dialog>
//   );
// }
