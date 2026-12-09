import{T as P}from"./TablePagination-Bb9kU4EE.js";import"./iframe-CUQXiXDc.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-dBJURrSR.js";import"./index-Cza6bXNi.js";import"./Select-DmYZ-XAn.js";import"./BUIRoutingProvider-CJx54beD.js";import"./useFocusRing-C5owfsOC.js";import"./Button-sbBGmnmI.js";import"./utils-BBP819Ef.js";import"./Label-DnWFUGRq.js";import"./Hidden-DNavN75L.js";import"./useLabel-D2bgC4WL.js";import"./useLabels-B56D7iEC.js";import"./number-DaBBEI3G.js";import"./I18nProvider-C8KehtUU.js";import"./useButton-D-o1B8BP.js";import"./usePress-xyHgSyOb.js";import"./textSelection-BGB4qkFx.js";import"./getMetaValue-7iKoEEAx.js";import"./useHover-DY71O5fu.js";import"./FieldError-B7JrKZ0n.js";import"./Text-bku0U2bK.js";import"./Form-Df2AOvc3.js";import"./useFormValidation-DblS4Mrk.js";import"./ListBox-DJ60Pl-j.js";import"./useCollection-xJDDt5Zj.js";import"./keyboard-CuWYVijM.js";import"./FocusScope-0sufgw9H.js";import"./useEvent-CAJadrIo.js";import"./useControlledState-jAypMb1J.js";import"./useLoadMoreSentinel-B-O1AoT_.js";import"./Autocomplete-uv9m1sjD.js";import"./useLocalizedStringFormatter-D4FP866s.js";import"./SelectionIndicator-1TZ9CaNM.js";import"./useListState-Apgpvf1t.js";import"./Dialog-Ddi-OWbR.js";import"./Heading-yjxzq3ZQ.js";import"./useOverlayTriggerState-DIviif5U.js";import"./VisuallyHidden-D3gx7yP_.js";import"./animation-09Y9if9e.js";import"./useField-CFTC5ENB.js";import"./useFormReset-CxoX1L-x.js";import"./Input-D0UvTU4i.js";import"./SearchField-BvGEbzr8.js";import"./useTextField-BvEugBmY.js";import"./useFilter-CAGrdD29.js";import"./useCollectionAdapter-DMNodLXf.js";import"./Avatar-CLMFwn_N.js";import"./Skeleton-D1KM92hV.js";import"./FieldLabel-ZFS5-E08.js";import"./FieldError-TYj6n641.js";import"./Popover-COpcWAo_.js";import"./Text-B2RJyyz6.js";import"./ButtonIcon-BknpskHj.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
