import{T as P}from"./TablePagination-COduuDgg.js";import"./iframe-Xqj5exDl.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-Bhc-SuuZ.js";import"./index-Emym6ZCg.js";import"./Select-DsyNLmeV.js";import"./BUIRoutingProvider-ZfLLOqYX.js";import"./useFocusRing-Cvkhu5_n.js";import"./Button-BHNIYcYh.js";import"./utils-aMtN-DCR.js";import"./Label-C-tcBRit.js";import"./Hidden-Rzz-Q1wq.js";import"./useLabel-sgdGvkTj.js";import"./useLabels-Cewbn2iM.js";import"./number-DRbb1YGk.js";import"./I18nProvider-DHf_0bRa.js";import"./useButton-CBdXi3VR.js";import"./usePress-ekQIpkPe.js";import"./textSelection-BqDlJln0.js";import"./getMetaValue-ymXTSrnr.js";import"./useHover-Dd2UVNmq.js";import"./FieldError-DX9Ep3Hk.js";import"./Text-CwgddkcI.js";import"./Form-C9ttHEA-.js";import"./useFormValidation-HoBlKYJx.js";import"./ListBox-C4YizFOy.js";import"./useCollection-D0Jb9bsL.js";import"./keyboard-DH3GCBV_.js";import"./FocusScope-1nJdMTBh.js";import"./useEvent-BxtZrWBg.js";import"./useControlledState-GUtw7vz7.js";import"./useLoadMoreSentinel-Ic3xZzl6.js";import"./Autocomplete-BmwSGCcT.js";import"./useLocalizedStringFormatter-DIEvXaPr.js";import"./SelectionIndicator-Bokj2zR7.js";import"./useListState-CH8KkHSB.js";import"./Dialog-DhC0jHzB.js";import"./Heading-BiUglefO.js";import"./useOverlayTriggerState-Ros1DVS5.js";import"./VisuallyHidden-CDHhHOGx.js";import"./animation-C-MYs_Sl.js";import"./useField-B3QpaPWr.js";import"./useFormReset-BBTjbgLY.js";import"./Input-uoXY3mGi.js";import"./SearchField-C1X7cwYf.js";import"./useTextField-05JqLQEY.js";import"./useFilter-C9q96kgN.js";import"./useCollectionAdapter-Ci9W8xlY.js";import"./Avatar-DQTqLkJk.js";import"./Skeleton-CapUHIpN.js";import"./FieldLabel--qFwoV5k.js";import"./FieldError-CG0auzlJ.js";import"./Popover-V8AA9QHu.js";import"./Text-ZNWfQaZz.js";import"./ButtonIcon-B2jpavF-.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};const he=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,a as LastPage,r as MiddlePage,t as WithoutPageSizeOptions,he as __namedExportsOrder,de as default};
