import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-wOQ48tvl.js";import{T as y}from"./TestRouter-B-yDglzd.js";import{P as l}from"./PluginHeader-kCCCKGv7.js";import{C as p}from"./Container-VqOZNy8x.js";import{T as t}from"./Text-ZSI5-IuA.js";import{B as j}from"./BUIProvider-DMpK2Npp.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BQPcki5D.js";import"./index-D9pkheSS.js";import"./utils-BMN5EPJK.js";import"./useObjectRef-CBLoYG0b.js";import"./useCollection-BLQ7JVZi.js";import"./CollectionBuilder-EIwtREYM.js";import"./filterDOMProps-4WW7YgQ9.js";import"./openLink-BAlh8m2g.js";import"./Hidden-vcBl7Guh.js";import"./keyboard-5a99rQ90.js";import"./getMetaValue-BIdg-ha7.js";import"./FocusScope-jz7nxUrC.js";import"./useEvent-C1nFOXZL.js";import"./useFocusRing-ChoIdzON.js";import"./I18nProvider-BWhHJcWj.js";import"./usePress-B1A3Gsr7.js";import"./textSelection-BSB1lUtl.js";import"./useControlledState-BrL7wu9M.js";import"./Link-BEuifgY1.js";import"./useLink-a05QcItY.js";import"./useHover-BAVrh_8W.js";import"./useLocalizedStringFormatter-B-Mg3XxB.js";import"./Button-CI5UUkhm.js";import"./Label-B5X2HxGe.js";import"./useLabel-DT77pOmr.js";import"./useLabels-CqLv0P9p.js";import"./number-CKjuzDMG.js";import"./useButton-2sdE1FS7.js";import"./Menu-Bi0AdlFr.js";import"./Autocomplete-3UtPbs2L.js";import"./useLoadMoreSentinel-CTk5APOj.js";import"./Input-CczGhODW.js";import"./ListBox-Bm4Q3vPr.js";import"./SelectionIndicator-BRmikCOn.js";import"./Separator-B6K-GaZE.js";import"./Text-Cmwu8jx5.js";import"./useListState-ajSpnI9X.js";import"./Dialog-XLc8_I8Q.js";import"./Heading-l4Aakeym.js";import"./useOverlayTriggerState-DnHcqmJI.js";import"./VisuallyHidden-cYA0LOPq.js";import"./animation-DJAkQpUR.js";import"./SearchField-BZjQStc8.js";import"./FieldError-BR69Jx0s.js";import"./Form-CjaEv97T.js";import"./useFormValidation-CSExzoqA.js";import"./useTextField-DNu5Y2Vq.js";import"./useField-BrZDWD5o.js";import"./useFormReset-FGAApq89.js";import"./Virtualizer-Cqz9V67z.js";import"./useFilter-Cd6jXjZr.js";import"./getNodeText-BiH06cx6.js";import"./BUIRoutingProvider-BCzoMWpn.js";import"./Link-CAcsrfkU.js";import"./Tooltip-DAeyAHxy.js";import"./useTooltipTriggerState-Cwx-M42A.js";import"./VisuallyHidden-CvI4DjmH.js";import"./Tabs-DdeZIiHN.js";import"./useHasTabbableChild-r4FqcCKL.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
