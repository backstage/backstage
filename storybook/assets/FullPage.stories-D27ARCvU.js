import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-BtvOo3VJ.js";import{T as y}from"./TestRouter-1kvEimUn.js";import{P as l}from"./PluginHeader-NrIW24a-.js";import{C as p}from"./Container-BQ-CoDS_.js";import{T as t}from"./Text-BXNv118Y.js";import{B as j}from"./BUIProvider-B_7dgsEJ.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CRhF2GZ1.js";import"./index-Bg82LqBH.js";import"./utils-EfuOING2.js";import"./useObjectRef-DoQiTI_Y.js";import"./useCollection-C7zVpysV.js";import"./CollectionBuilder-CFyXoM7A.js";import"./filterDOMProps-QA-AE9bE.js";import"./openLink-B4sF6Lbl.js";import"./Hidden-eHX5Bj47.js";import"./keyboard-aR30dB6k.js";import"./getMetaValue-Ciie50y4.js";import"./FocusScope-CidfQCqn.js";import"./useEvent-DwJGdyXE.js";import"./useFocusRing-UNBL1K6_.js";import"./I18nProvider-2tNwmpId.js";import"./usePress-CS85Dfaa.js";import"./textSelection-DeRxzHHU.js";import"./useControlledState-Bussyi8Z.js";import"./Link-Byrke18M.js";import"./useLink-BcQqBiW-.js";import"./useHover-BoxDAK9q.js";import"./useLocalizedStringFormatter-BJg8iJOT.js";import"./Button-B949pR6m.js";import"./Label-DPNFIRgD.js";import"./useLabel-CxKLn0mw.js";import"./useLabels-2pl0wiky.js";import"./number-nhn5OECu.js";import"./useButton-DU8e_D9v.js";import"./Menu-ORWa1p3B.js";import"./Autocomplete-SMR5cJxp.js";import"./useLoadMoreSentinel-BZzWqD7g.js";import"./Input-DV2h9leg.js";import"./ListBox-kAKS78q1.js";import"./SelectionIndicator-D9SzhdUL.js";import"./Separator-DuKEds9l.js";import"./Text-CE0xQix5.js";import"./useListState-1wCYlX8B.js";import"./Dialog-DhiW1TVp.js";import"./Heading-DZ7R-VW6.js";import"./useOverlayTriggerState-ByoJ5Jcx.js";import"./VisuallyHidden-CRSHrk8h.js";import"./animation-CMtB52UL.js";import"./SearchField-ChQq8XBN.js";import"./FieldError-TVNijSW9.js";import"./Form-BoKIvfLm.js";import"./useFormValidation-CTysNA6d.js";import"./useTextField-ByQc-R8C.js";import"./useField-2Jc2rL9i.js";import"./useFormReset-D5CUqTl6.js";import"./Virtualizer-3xDoe3ya.js";import"./useFilter-C9S59HvC.js";import"./getNodeText-CQLDt-kA.js";import"./BUIRoutingProvider-DYGGRSPY.js";import"./Link-C86yzwKZ.js";import"./Tooltip-DxMg-KmR.js";import"./useTooltipTriggerState-D_dQ6Maq.js";import"./VisuallyHidden-DyH_w2dx.js";import"./Tabs-CUHWz_Ch.js";import"./useHasTabbableChild-BsIJz5kN.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
