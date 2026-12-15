import{T as P}from"./TablePagination-cTEtOgvE.js";import"./iframe-BZBObgiA.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DBH6oAW6.js";import"./index-BMza9I0G.js";import"./Select-DKtmwNhA.js";import"./BUIRoutingProvider-BWgQ8kP1.js";import"./useFocusRing-DsawDYzN.js";import"./Button-WzWbdkZ-.js";import"./utils-C1B7bEcI.js";import"./Label-DjVxMlQz.js";import"./Hidden-Bx8Iwlrt.js";import"./useLabel-Bxw0mHd3.js";import"./useLabels-BSrgJ2w7.js";import"./number-DbrPlcyt.js";import"./I18nProvider-dShRF4M4.js";import"./useButton-CinB0lSH.js";import"./usePress-ImiIimTs.js";import"./textSelection-C-REC0DQ.js";import"./getMetaValue-DLcarffs.js";import"./useHover-CCuEBajy.js";import"./FieldError-Dh2uc9YY.js";import"./Text-C6PD2cjL.js";import"./Form-DSSo4aPR.js";import"./useFormValidation-CkLdtmJO.js";import"./ListBox-D01SL7wG.js";import"./useCollection-CQA36lk2.js";import"./keyboard-BIa5TKPO.js";import"./FocusScope-y2XBPMkJ.js";import"./useEvent-DdzNvOB2.js";import"./useControlledState-CDwW8Mx5.js";import"./useLoadMoreSentinel-DUfPX5De.js";import"./Autocomplete-DYvvqcA_.js";import"./useLocalizedStringFormatter-HOb1rXIt.js";import"./SelectionIndicator-B4YwkvXN.js";import"./useListState-L1iVCoDw.js";import"./Dialog-DcQVNErd.js";import"./Heading-DVKQymLg.js";import"./useOverlayTriggerState-DVcYvQCB.js";import"./VisuallyHidden-Ar3P-T0m.js";import"./animation-D4IYHC0x.js";import"./useField-jH5ux3rL.js";import"./useFormReset-Dquwb-DL.js";import"./Input-DX-LHEfK.js";import"./SearchField-BclU6ZeK.js";import"./useTextField-DdnD8BsQ.js";import"./useFilter-CZtMzsMz.js";import"./useCollectionAdapter-Dh9tpnLq.js";import"./Avatar-BbpOl6Sf.js";import"./Skeleton-DF7TQ00v.js";import"./FieldLabel-DT4iJZtr.js";import"./FieldError-Dqtn5ez3.js";import"./Popover-BzlMmD0T.js";import"./Text-BMP4c9FK.js";import"./ButtonIcon-C1OEytVm.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
