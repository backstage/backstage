import{T as f}from"./TablePagination-BVEhVCGA.js";import"./iframe-CF0-AcsJ.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-ZjImbC00.js";import"./index-D9lW9pMt.js";import"./Select-Cx_IEgbZ.js";import"./BUIRoutingProvider-BYFxjjJA.js";import"./openLink-B85UO-Ar.js";import"./Button-DG-wkdPT.js";import"./utils-D4RJMG6x.js";import"./Label-CHQuIh-q.js";import"./Hidden-BlahNl2H.js";import"./filterDOMProps-DsT7Nngk.js";import"./useLabel-C-VH0Da_.js";import"./useLabels-j2Tt06_b.js";import"./number-DfisxWep.js";import"./I18nProvider-CmJFJXK5.js";import"./useButton-DobOT5jU.js";import"./usePress-B3oob9GW.js";import"./textSelection-BeOZBMs9.js";import"./getMetaValue-DDMPH0pv.js";import"./useFocusRing-dmcimH-L.js";import"./useHover-CXjPEJhp.js";import"./FieldError-PcCBnzsJ.js";import"./Text-DlwyDWL7.js";import"./Form-qBEmwpIx.js";import"./useFormValidation-TmYy-rBX.js";import"./ListBox-DSobTdyS.js";import"./useCollection-_bTEs4FR.js";import"./CollectionBuilder-DUKLAZ6k.js";import"./keyboard-BeHf6BLn.js";import"./FocusScope-CnXWPvgJ.js";import"./useEvent-BgD3jhnE.js";import"./useControlledState-CnBkzvGD.js";import"./useLoadMoreSentinel-C4Sgsi9H.js";import"./Autocomplete-DcWY6L_N.js";import"./useLocalizedStringFormatter-o0rEkr52.js";import"./SelectionIndicator-DS-SsUBy.js";import"./Separator-D1CvN6z7.js";import"./useListState-vO3eQXtx.js";import"./Dialog-BIPiyuTa.js";import"./Heading-DMoCtFxa.js";import"./useOverlayTriggerState-DV9U9fnS.js";import"./VisuallyHidden-Ccj3oVJs.js";import"./animation-B3dAYloo.js";import"./useField-Bq0jLlmx.js";import"./useFormReset-Bx1tEZL5.js";import"./Input-DYcndlzf.js";import"./SearchField-BOKk4Sco.js";import"./useTextField-Cit3z_sT.js";import"./useFilter-19KXGlU-.js";import"./useCollectionAdapter-CRDdgQf5.js";import"./Avatar-4UJDIZdH.js";import"./Skeleton-53mkL-Mc.js";import"./FieldLabel-Cw_Wsz62.js";import"./FieldError-C1nnMDQ0.js";import"./Popover-BZCU5Sks.js";import"./Text-C0Uy_x2r.js";import"./ButtonIcon-CYqvvRMz.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
