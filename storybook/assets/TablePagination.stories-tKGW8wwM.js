import{T as P}from"./TablePagination-CvVjsuND.js";import"./iframe-CKNy6aGM.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-C-5JtxzV.js";import"./index-BNvWvIs0.js";import"./Select-CEkRNVA3.js";import"./BUIRoutingProvider-D9kT_k1t.js";import"./useFocusRing-cyKP6M4h.js";import"./Button-C38E5Xw8.js";import"./utils-75NEmdQi.js";import"./Label-Bc9gNGTW.js";import"./Hidden-COjCjqpM.js";import"./useLabel-CWVEEvCP.js";import"./useLabels-D8Tot-nq.js";import"./number-xzsMVIgj.js";import"./I18nProvider-BUyGKFuJ.js";import"./useButton-z3jC2Er-.js";import"./usePress-CZB9NiP0.js";import"./textSelection-BmWFCMoV.js";import"./getMetaValue-J7iAOG7w.js";import"./useHover-DdHbntX2.js";import"./FieldError-Bd5LKR9n.js";import"./Text-Dpi-FiyH.js";import"./Form-BZorKivr.js";import"./useFormValidation-B-gCMkZA.js";import"./ListBox-BdJg6-JS.js";import"./useCollection-Dr3Xbe_f.js";import"./keyboard-Dtxrz7v8.js";import"./FocusScope-B7Xofo-U.js";import"./useEvent-B4qS2khl.js";import"./useControlledState-BcsFVVkk.js";import"./useLoadMoreSentinel-9GJL_20S.js";import"./Autocomplete-PHKplMHI.js";import"./useLocalizedStringFormatter-Dn2W4nx_.js";import"./SelectionIndicator-CH15wmZO.js";import"./useListState-BTWf2_rt.js";import"./Dialog-CIjVhs58.js";import"./Heading-BzT_W6Tj.js";import"./useOverlayTriggerState-BI-JEyUk.js";import"./VisuallyHidden-Cr_1xA2f.js";import"./animation-x0RlwI42.js";import"./useField-CH-7fGU6.js";import"./useFormReset-2fuQT93q.js";import"./Input-CzExoKiK.js";import"./SearchField-C0kWt__u.js";import"./useTextField-CMdJmaAz.js";import"./useFilter-CiT5CGz_.js";import"./useCollectionAdapter-DWvPB5cP.js";import"./Avatar-Bs1-MLy8.js";import"./Skeleton-DZ6dTasr.js";import"./FieldLabel-eGF16mtD.js";import"./FieldError-Celw7cFB.js";import"./Popover-Cq3Cspzt.js";import"./Text-BV_cUalD.js";import"./ButtonIcon-DTlsDoBO.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
