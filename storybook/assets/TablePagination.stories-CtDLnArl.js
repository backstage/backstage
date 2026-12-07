import{T as P}from"./TablePagination-WdDqFdgu.js";import"./iframe-Dp8v_Dt_.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-BMdFgWXI.js";import"./index-9569GYu0.js";import"./Select-FW74riqf.js";import"./BUIRoutingProvider-BE2XJalf.js";import"./useFocusRing-CNs5ucQU.js";import"./Button-DTKtDuH7.js";import"./utils-D1dem5_e.js";import"./Label-CnFis3UY.js";import"./Hidden-9zpKJfme.js";import"./useLabel-DofGnKws.js";import"./useLabels-D08yq33g.js";import"./number-D_dCMQp5.js";import"./I18nProvider-sGzTRj-X.js";import"./useButton-BT9GlH7M.js";import"./usePress-CkXKMP1b.js";import"./textSelection-CIHvGMR4.js";import"./getMetaValue-Bp2OJ99Z.js";import"./useHover-BdZPAHzo.js";import"./FieldError-CZvA-lp5.js";import"./Text-DahvfHRC.js";import"./Form-DrCmL0HC.js";import"./useFormValidation-WOi7iJj1.js";import"./ListBox-DvseuRFz.js";import"./useCollection-zEg6dJTT.js";import"./keyboard-Dz6S-Gu9.js";import"./FocusScope-CNfQ7B2L.js";import"./useEvent-DIIndjC0.js";import"./useControlledState-C1VxP1c0.js";import"./useLoadMoreSentinel-DejzMJ5B.js";import"./Autocomplete-5WhRL4G-.js";import"./useLocalizedStringFormatter-hxGdwEx3.js";import"./SelectionIndicator-CdBk4-Q0.js";import"./useListState-CMKs8opl.js";import"./Dialog-DQGt4otC.js";import"./Heading-B55oDY8-.js";import"./useOverlayTriggerState-Bqdu-v16.js";import"./VisuallyHidden-B-PkoDpj.js";import"./animation-CHDfCjtg.js";import"./useField-B30HK8Bm.js";import"./useFormReset-D8QaXzcf.js";import"./Input-Bcj6wd7-.js";import"./SearchField-BczqFX35.js";import"./useTextField-DnGJViow.js";import"./useFilter-CkDZ9AAO.js";import"./useCollectionAdapter-ByXK_ZjZ.js";import"./Avatar-I5B5u93X.js";import"./Skeleton-D17EwoAT.js";import"./FieldLabel-DF1mSggP.js";import"./FieldError-eoSg9Ae0.js";import"./Popover-CyW5UVhG.js";import"./Text-_VZo2Lv_.js";import"./ButtonIcon-Bhf-wEaK.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
