import{T as P}from"./TablePagination-BzvYNjT0.js";import"./iframe-CTv_ThWl.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-BqhUOl2T.js";import"./index-B4BWNHky.js";import"./Select-D5Fz5k-A.js";import"./BUIRoutingProvider-CVYfFteN.js";import"./useFocusRing-x6gNxpEG.js";import"./Button-CIkDFgRD.js";import"./utils-DFtPqwza.js";import"./Label-S_keZ4tA.js";import"./Hidden-BbcvXWe8.js";import"./useLabel-CB8v1dV4.js";import"./useLabels-BF7nFqCN.js";import"./number-KVwPX_L5.js";import"./I18nProvider-DHc0m-Xj.js";import"./useButton-D5FbBPqB.js";import"./usePress-KH4SPP2C.js";import"./textSelection-C-XN40PG.js";import"./getMetaValue-BQS3TXIf.js";import"./useHover-CIyqVL-0.js";import"./FieldError-B_rm_wNt.js";import"./Text-CkTk1pxt.js";import"./Form-PhZJMBPW.js";import"./useFormValidation-CBh_IGxZ.js";import"./ListBox-0SmjGHaT.js";import"./useCollection-HNtjIssE.js";import"./keyboard-yaq_Wh2_.js";import"./FocusScope-BVJXfHjY.js";import"./useEvent-CqFob8BR.js";import"./useControlledState-CkN4iPZj.js";import"./useLoadMoreSentinel-D-pQyyze.js";import"./Autocomplete-CFLhzt1p.js";import"./useLocalizedStringFormatter-DsPw48O8.js";import"./SelectionIndicator-CnK7C02F.js";import"./useListState-s8VKVtYs.js";import"./Dialog-Cm0or2Np.js";import"./Heading-CwVn40VH.js";import"./useOverlayTriggerState-DVLGRdsO.js";import"./VisuallyHidden-DgU1nmVc.js";import"./animation-Cdojz8Xp.js";import"./useField-D2arO3pR.js";import"./useFormReset-Hp1rPbJD.js";import"./Input-CG2VcQt1.js";import"./SearchField-A9TUKAau.js";import"./useTextField-CooF2WiG.js";import"./useFilter-ChKLNyVy.js";import"./useCollectionAdapter-C6-2cP0H.js";import"./Avatar-Dn9mEDFJ.js";import"./Skeleton-BZGN-iGp.js";import"./FieldLabel-BoxnJKVm.js";import"./FieldError-CGAd_CPV.js";import"./Popover-B5GoGLct.js";import"./Text-BiIpbA49.js";import"./ButtonIcon-B2FTMp-N.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
