import{T as f}from"./TablePagination-CMOIXFYi.js";import"./iframe-CD2zXzcs.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DJRh9JGT.js";import"./index-BspdXi3g.js";import"./Select-CC15fcjO.js";import"./BUIRoutingProvider-BKV06I-g.js";import"./openLink-BXXgcBlN.js";import"./Button-BB9k1ggQ.js";import"./utils-Cj-oO68f.js";import"./Label-ChYh3kUK.js";import"./Hidden-CrgFtWjX.js";import"./filterDOMProps-Umtix6XL.js";import"./useLabel-WQDOiWnm.js";import"./useLabels-BNWSunDM.js";import"./number-D1CSN5V1.js";import"./I18nProvider-C7ftY33w.js";import"./useButton-DKhLijhh.js";import"./usePress-DaROBpOK.js";import"./textSelection-DYEgcXW1.js";import"./getMetaValue-mx_gdn-H.js";import"./useFocusRing-W3-tBIz4.js";import"./useHover-B3zKue9k.js";import"./FieldError-DZpOcghp.js";import"./Text-BRGDf89B.js";import"./Form-B7GEKlDv.js";import"./useFormValidation-UnarOL8N.js";import"./ListBox-DaFlhM3r.js";import"./useCollection-O4KBuHYd.js";import"./CollectionBuilder-Cyq6pSSF.js";import"./keyboard-CSdOPl3x.js";import"./FocusScope-BZkpYYEI.js";import"./useEvent-D-5YRUsj.js";import"./useControlledState-CRXFSynv.js";import"./useLoadMoreSentinel-D4DGkhAC.js";import"./Autocomplete-Yp-3bB0I.js";import"./useLocalizedStringFormatter-DJWG3Vhf.js";import"./SelectionIndicator-Cudpc3Yz.js";import"./Separator-DOjR7akC.js";import"./useListState-BXa6KAvL.js";import"./Dialog-B6T02D1_.js";import"./Heading-CRGjiz_z.js";import"./useOverlayTriggerState-2Em1B9I2.js";import"./VisuallyHidden-vJlZYNUz.js";import"./animation-BsP_TlyG.js";import"./useField-CoyaFY-a.js";import"./useFormReset-CmlNva1e.js";import"./Input-DvwOjczd.js";import"./SearchField-Cnc5PPMl.js";import"./useTextField-DKtq2jTo.js";import"./useFilter--tFf9cou.js";import"./useCollectionAdapter-DUVk0SYx.js";import"./Avatar-DiKbrYMc.js";import"./Skeleton-BkISlOmM.js";import"./FieldLabel-Dgia-LFp.js";import"./FieldError-BiXKWF8h.js";import"./Popover-BD9tqjfM.js";import"./Text-CeKrLRnF.js";import"./ButtonIcon-CJivZjOU.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
