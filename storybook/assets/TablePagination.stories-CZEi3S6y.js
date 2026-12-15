import{T as P}from"./TablePagination-C897ceRX.js";import"./iframe-lfC7jl7C.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-BiwgDkDQ.js";import"./index-BQfQN3U6.js";import"./Select-nOuC0H4V.js";import"./BUIRoutingProvider-S7FMukBN.js";import"./filterDOMProps-48ztgx5K.js";import"./Button-LFv3qPK7.js";import"./utils-C8LdJ9dx.js";import"./Label-DB7UZ7a6.js";import"./Hidden-BHmxfTe0.js";import"./useLabel-DrYRmrvF.js";import"./useLabels-CDykKoxK.js";import"./number-MtohhvIB.js";import"./I18nProvider-DLFDxFCu.js";import"./useButton-CNKPO-Zn.js";import"./usePress-Btf4AdIT.js";import"./textSelection-BKp8C0kn.js";import"./getMetaValue-BGAt79xR.js";import"./useFocusRing-DLd5cX_d.js";import"./useHover-B68UpH1p.js";import"./FieldError-B1DdYFeT.js";import"./Text-Dv8EWiYG.js";import"./Form-ArQAZ6_E.js";import"./useFormValidation-BSs-c7mv.js";import"./ListBox-0USDXUFW.js";import"./useCollection-AdvwxsaO.js";import"./CollectionBuilder-B2EPxfRu.js";import"./keyboard-NuACM1MS.js";import"./FocusScope-xlrgETs-.js";import"./useEvent-Dg4TUMfE.js";import"./useControlledState-DeK50EMv.js";import"./useLoadMoreSentinel-CuOd-89X.js";import"./Autocomplete-DzGfDvPY.js";import"./useLocalizedStringFormatter-CnQZp5r9.js";import"./SelectionIndicator-FLCamrlt.js";import"./Separator-gYBzolLz.js";import"./useListState-BGtCsw0r.js";import"./Dialog-BFhq-85O.js";import"./Heading-VDguMyp-.js";import"./useOverlayTriggerState-BoXdZB7P.js";import"./VisuallyHidden-ByqQFYN0.js";import"./animation-B6vZXyhB.js";import"./useField-DOiRgfMx.js";import"./useFormReset-0TgbE_6r.js";import"./Input-vJOiGMx9.js";import"./SearchField-1zOFkVvw.js";import"./useTextField-BYZu9MJz.js";import"./useFilter-B24lwBS9.js";import"./useCollectionAdapter-BOTPiKOD.js";import"./Avatar-B6S7_5rZ.js";import"./Skeleton-Bs2tPW5W.js";import"./FieldLabel-CmM4-GpG.js";import"./FieldError-BG8uIdlE.js";import"./Popover-BrynXAgY.js";import"./Text-DkJK9vyj.js";import"./ButtonIcon-mb-9-maH.js";const p=()=>{},ze={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},r={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},a={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
