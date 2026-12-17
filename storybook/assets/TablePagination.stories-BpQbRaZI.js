import{T as f}from"./TablePagination-4fuK89Zo.js";import"./iframe-jjS6eylU.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-D2Ev3rzQ.js";import"./index-DSTCsFbJ.js";import"./Select-BYmQCevP.js";import"./BUIRoutingProvider-BaDUM_ik.js";import"./openLink-DbbFQ-i4.js";import"./Button-Aj1toD23.js";import"./utils-CgYfUuxp.js";import"./Label-Cp4PCFaA.js";import"./Hidden-ChOPstBT.js";import"./filterDOMProps-D8vGlrkp.js";import"./useLabel-B22XEMGN.js";import"./useLabels-B0nMMSsU.js";import"./number-BpJKL9Q2.js";import"./I18nProvider-rnOrZR3I.js";import"./useButton-C6_Q6Etp.js";import"./usePress-miOwHerq.js";import"./textSelection-D6bSn2LK.js";import"./getMetaValue-CDNIumLV.js";import"./useFocusRing-Ci208nbI.js";import"./useHover-CXpcPMUR.js";import"./FieldError-BXDDzOwG.js";import"./Text-JkIJn8ai.js";import"./Form-DV-h08TX.js";import"./useFormValidation-Dln0gpNc.js";import"./ListBox-B1OAsnRw.js";import"./useCollection-D1geLDbN.js";import"./CollectionBuilder-0diN7SdR.js";import"./keyboard-C0siUIgK.js";import"./FocusScope-ZdkJ2Xts.js";import"./useEvent-Dj5VW9VC.js";import"./useControlledState-BNPefBBH.js";import"./useLoadMoreSentinel-CoDvHRbu.js";import"./Autocomplete-B_P_x4cC.js";import"./useLocalizedStringFormatter-BzwAzKGx.js";import"./SelectionIndicator-Dzt590Rd.js";import"./Separator-BzO6aV3v.js";import"./useListState-ApYEAjPM.js";import"./Dialog-DlMS-C6g.js";import"./Heading-D5U22-sj.js";import"./useOverlayTriggerState-Dd6FZ7-V.js";import"./VisuallyHidden-jvgQhv9C.js";import"./animation-DNWrAyMu.js";import"./useField-BAWp1ItM.js";import"./useFormReset-B5Da2p3N.js";import"./Input-BeLXmAx-.js";import"./SearchField-BPTYBops.js";import"./useTextField-C6_wa5_y.js";import"./useFilter-DcU-wkEb.js";import"./useCollectionAdapter-BcUgIySm.js";import"./Avatar-CC_BMh3X.js";import"./Skeleton-D3zLe-nS.js";import"./FieldLabel-CXzKG447.js";import"./FieldError-DAkAA5mj.js";import"./Popover-CAaobJ34.js";import"./Text-DYcT1_La.js";import"./ButtonIcon-Cicek75R.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
