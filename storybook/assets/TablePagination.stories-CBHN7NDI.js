import{T as P}from"./TablePagination-CzubjoYy.js";import"./iframe-DEE2ntX9.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DuWtVpWa.js";import"./index-LfhxIpwK.js";import"./Select-DSV1no0s.js";import"./BUIRoutingProvider-BKR7eviO.js";import"./useFocusRing-nhQpDwi9.js";import"./Button-1-ZPT8s_.js";import"./utils-B1B27vMU.js";import"./Label-BKfkKIGK.js";import"./Hidden-B-8ILQrm.js";import"./useLabel-bP1Bvbai.js";import"./useLabels-DSIwTtOS.js";import"./number-k-X4nBqu.js";import"./I18nProvider-i9_XOPpi.js";import"./useButton-Bt-6yObf.js";import"./usePress-C0d3RHq4.js";import"./textSelection-PLqaCGUS.js";import"./getMetaValue-DAjHZOEB.js";import"./useHover-BKxoqtDF.js";import"./FieldError-DPPDBguU.js";import"./Text-1D7x-RoI.js";import"./Form-BYMvuxY7.js";import"./useFormValidation-D8gN3-JM.js";import"./ListBox-COMPR0MC.js";import"./useCollection-BwZ5_x_m.js";import"./keyboard-DmcBtrHf.js";import"./FocusScope-DOkYJEDg.js";import"./useEvent-BHozn2gW.js";import"./useControlledState--PPa3adX.js";import"./useLoadMoreSentinel-CUjFojVw.js";import"./Autocomplete-CDXZFB2e.js";import"./useLocalizedStringFormatter-BNnOGBsH.js";import"./SelectionIndicator-BzzC_sim.js";import"./useListState-D6mdTJ4O.js";import"./Dialog-6ACZLHjg.js";import"./Heading-C6fs-WHj.js";import"./useOverlayTriggerState-CNh_40gw.js";import"./VisuallyHidden-CVpKRT_Y.js";import"./animation-BDfcdPPX.js";import"./useField-C8P-fTjo.js";import"./useFormReset-Ccaa2yR_.js";import"./Input-CaPuF-Ig.js";import"./SearchField-pl4bR45z.js";import"./useTextField-CCXi07HR.js";import"./useFilter-DpU-8xCy.js";import"./useCollectionAdapter-BQ1S-sqo.js";import"./Avatar-DyUpRb5X.js";import"./Skeleton-DqGKdHQB.js";import"./FieldLabel-BJL3NmJo.js";import"./FieldError-qF0QkG2J.js";import"./Popover-C_lIAjeN.js";import"./Text-EEVoNUix.js";import"./ButtonIcon-czjx82sE.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
