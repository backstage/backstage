import{T as f}from"./TablePagination-CEUZlxks.js";import"./iframe-DTXOtOZy.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-CIEsT_q6.js";import"./index-DCju3XKR.js";import"./Select-DoCX2ZXU.js";import"./BUIRoutingProvider-DgCQv4CT.js";import"./openLink-6FD6YHd-.js";import"./Button-DmoqzWnY.js";import"./utils-MkFKO6if.js";import"./Label-CuVlE5rk.js";import"./Hidden-BSbNdDku.js";import"./filterDOMProps-BPZYYRmM.js";import"./useLabel-CXhVEpe2.js";import"./useLabels-pfzjUnho.js";import"./number-BfM61LZI.js";import"./I18nProvider-BZwNWYaz.js";import"./useButton-CSbGpo9h.js";import"./usePress-Bxua8ZZv.js";import"./textSelection-CoSa7Rk4.js";import"./getMetaValue-CU0VvuAr.js";import"./useFocusRing-BvzMcejy.js";import"./useHover-DGe9Vy1b.js";import"./FieldError-BmOCB3Ow.js";import"./Text-DYQVXMLT.js";import"./Form-DksU7y3D.js";import"./useFormValidation-SZybrpdd.js";import"./ListBox-Bm7EzjzN.js";import"./useCollection-y91t-Fb1.js";import"./CollectionBuilder-jrprUP2N.js";import"./keyboard-Ca4nYyx2.js";import"./FocusScope-C9tMhMHL.js";import"./useEvent-BJ-iJDIa.js";import"./useControlledState-GURAuWfY.js";import"./useLoadMoreSentinel-DjwMdCXS.js";import"./Autocomplete-4xgGQIkQ.js";import"./useLocalizedStringFormatter-VYvHEzj5.js";import"./SelectionIndicator-BiCiuc5d.js";import"./Separator-BNb23lbq.js";import"./useListState-CKXEn4c3.js";import"./Dialog-DMPoDDDW.js";import"./Heading-CC4GZbwC.js";import"./useOverlayTriggerState-DPSCHDLA.js";import"./VisuallyHidden-DHt-jw_u.js";import"./animation-C9F86sgJ.js";import"./useField-D6oe9XJt.js";import"./useFormReset--LmhP8AR.js";import"./Input-Dhbzs7Hj.js";import"./SearchField-NQjBdzEv.js";import"./useTextField-3fd0xrd1.js";import"./useFilter-CRKSnVmb.js";import"./useCollectionAdapter-DOSvUsDm.js";import"./Avatar-BCZPd6xn.js";import"./Skeleton-DQxMD3hv.js";import"./FieldLabel-DhgJFV0c.js";import"./FieldError-C9qN9bF7.js";import"./Popover-BzmvgMYu.js";import"./Text-DdlSo9B5.js";import"./ButtonIcon-BTWqodwh.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onFirstPage: noop,
    onNextPage: noop,
    onPreviousPage: noop,
    onLastPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showFirstLastButtons: true
  }
}`,...t.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args
  }
}`,...r.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined,
    onFirstPage: undefined,
    onLastPage: undefined
  }
}`,...i.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 20,
    hasPreviousPage: true,
    getLabel: ({
      offset,
      pageSize,
      totalCount
    }) => {
      const page = Math.floor((offset ?? 0) / pageSize) + 1;
      const totalPages = Math.ceil((totalCount ?? 0) / pageSize);
      return \`Page \${page} of \${totalPages}\`;
    }
  }
}`,...p.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...g.parameters?.docs?.source}}};const Co=["Default","WithFirstLastButtons","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{i as CursorPagination,p as CustomLabel,o as Default,g as EmptyState,r as FirstPage,a as LastPage,s as MiddlePage,t as WithFirstLastButtons,n as WithoutPageSizeOptions,Co as __namedExportsOrder,Fo as default};
