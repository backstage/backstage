import{T as P}from"./TablePagination-CFhNQpGg.js";import"./iframe-CPGc5Cov.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-C7k0GMx_.js";import"./index-C7-e1D12.js";import"./Select-BZkR7zN3.js";import"./BUIRoutingProvider-C0FfIje3.js";import"./filterDOMProps-Biidl7th.js";import"./Button-CnJIKVWN.js";import"./utils-CowOA-JB.js";import"./Label-DAKYW3Pc.js";import"./Hidden-EVfg7Vhi.js";import"./useLabel-D_gu7v2A.js";import"./useLabels-HTPtnWFp.js";import"./number-CqkbLDPU.js";import"./I18nProvider-BGQ68X8s.js";import"./useButton-DtZzE1sH.js";import"./usePress-Dlg-BLqR.js";import"./textSelection-C5fT5kYh.js";import"./getMetaValue-C7D8BktZ.js";import"./useFocusRing-C4k90H3m.js";import"./useHover-YFf1pBw4.js";import"./FieldError-XE9QzkB8.js";import"./Text-bV3UBMM0.js";import"./Form-DDejUdvM.js";import"./useFormValidation-CWc-f6i6.js";import"./ListBox-DuKmO68g.js";import"./useCollection-CsMbl-49.js";import"./CollectionBuilder-B5xMLjBC.js";import"./keyboard-DCeO5tSR.js";import"./FocusScope-BX9tLTV1.js";import"./useEvent-05nWTenP.js";import"./useControlledState-DC0w6E4y.js";import"./useLoadMoreSentinel-DIl2OrDR.js";import"./Autocomplete-Cteslgfz.js";import"./useLocalizedStringFormatter-uy48gvw7.js";import"./SelectionIndicator-CQY3AC7Y.js";import"./Separator-B0JTLeYW.js";import"./useListState-BYrMyHyh.js";import"./Dialog-CG5q1pwz.js";import"./Heading-D3jopeqN.js";import"./useOverlayTriggerState-eIPn88oD.js";import"./VisuallyHidden-B_PI2855.js";import"./animation-Bm_SpAgI.js";import"./useField-BEnLTNCl.js";import"./useFormReset-Rs1mk6r1.js";import"./Input-OjzSNu-_.js";import"./SearchField-AONAKGCF.js";import"./useTextField-BpCZ_G8w.js";import"./useFilter-CaN4JVgJ.js";import"./useCollectionAdapter-Bpy9jGPh.js";import"./Avatar-BuWsBBhU.js";import"./Skeleton-u67jck_B.js";import"./FieldLabel-C5NUg-22.js";import"./FieldError-Cw87BQsu.js";import"./Popover-BI9iaCss.js";import"./Text-BfAjb5WH.js";import"./ButtonIcon-BEIw2wAO.js";const p=()=>{},ze={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},r={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},a={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onNextPage: noop,
    onPreviousPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...e.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args
  }
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...i.parameters?.docs?.source}}};const Ce=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,r as LastPage,a as MiddlePage,t as WithoutPageSizeOptions,Ce as __namedExportsOrder,ze as default};
